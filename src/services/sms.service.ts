import { Twilio } from 'twilio'
import { AppError } from '../utils/appError'
import { AuthOutcomes } from '../constants/auth/auth.outcomes'
import { AppConfig } from '../config/app.config'
import { createServiceLog } from '../logger/scoped'

const log = createServiceLog('SmsService')

export type SendVerificationResult = { demoCode?: string }

export class SmsService {
  private readonly client?: Twilio
  private readonly verifyServiceSid: string
  private readonly demoCodes = new Map<string, string>()

  constructor() {
    if (AppConfig.demoMode) {
      this.verifyServiceSid = ''
      return
    }
    this.client = new Twilio(
      AppConfig.twilio.accountSid,
      AppConfig.twilio.authToken,
    )
    this.verifyServiceSid = AppConfig.twilio.verifyServiceSid
  }

  private formatUSNumber(phoneNumber: string): string {
    const cleaned = phoneNumber.replaceAll(/\D/g, '')
    if (cleaned.length === 10) return `+1${cleaned}`
    if (cleaned.length === 11 && cleaned.startsWith('1')) return `+${cleaned}`

    throw AppError.BadRequest(
      AuthOutcomes.INVALID_PHONE_FORMAT.code,
      AuthOutcomes.INVALID_PHONE_FORMAT.message,
    )
  }

  async sendVerificationCode(phoneNumber: string): Promise<SendVerificationResult> {
    const formattedNumber = this.formatUSNumber(phoneNumber)

    if (AppConfig.demoMode) {
      const code = String(Math.floor(100000 + Math.random() * 900000))
      this.demoCodes.set(formattedNumber, code)
      log().info(
        { phoneNumber: formattedNumber, code },
        'DEMO_MODE: SMS verification code generated (not actually sent)',
      )
      return { demoCode: code }
    }

    try {
      await this.client!.verify.v2
        .services(this.verifyServiceSid)
        .verifications.create({ to: formattedNumber, channel: 'sms' })
      return {}
    } catch (error: any) {
      log().error(
        { err: error, twilioCode: error.code },
        'Twilio sendVerification failed',
      )
      if (error.code === 60203) {
        throw AppError.TooManyRequests(
          AuthOutcomes.SIGNUP_SMS_MAX_ATTEMPTS_EXCEEDED.code,
          AuthOutcomes.SIGNUP_SMS_MAX_ATTEMPTS_EXCEEDED.message,
        )
      }
      throw AppError.Internal(
        AuthOutcomes.SMS_SEND_FAILED.code,
        AuthOutcomes.SMS_SEND_FAILED.message,
      )
    }
  }

  async checkVerificationCode(phoneNumber: string, code: string) {
    const formattedNumber = this.formatUSNumber(phoneNumber)

    if (AppConfig.demoMode) {
      const expected = this.demoCodes.get(formattedNumber)
      if (!expected || expected !== code) {
        throw AppError.BadRequest(
          AuthOutcomes.SIGNUP_SMS_INVALID_CODE.code,
          AuthOutcomes.SIGNUP_SMS_INVALID_CODE.message,
        )
      }
      this.demoCodes.delete(formattedNumber)
      return true
    }

    try {
      const verification = await this.client!.verify.v2
        .services(this.verifyServiceSid)
        .verificationChecks.create({ to: formattedNumber, code })

      if (verification.status !== 'approved') {
        throw AppError.BadRequest(
          AuthOutcomes.SIGNUP_SMS_INVALID_CODE.code,
          AuthOutcomes.SIGNUP_SMS_INVALID_CODE.message,
        )
      }
      return true
    } catch (error: any) {
      if (error instanceof AppError) throw error
      throw AppError.BadRequest(
        AuthOutcomes.SIGNUP_SMS_NO_PENDING_VERIFICATION.code,
        AuthOutcomes.SIGNUP_SMS_NO_PENDING_VERIFICATION.message,
      )
    }
  }
}
