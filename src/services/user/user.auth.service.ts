import mongoose from 'mongoose'
import { UserRepository } from '../../repositories/user.repository'
import { PendingUserRepository } from '../../repositories/pending.user.repository'
import { SmsService } from '../sms.service'
import { UserTokenService } from './user.token.service'
import { AppError } from '../../utils/appError'
import { AuthOutcomes } from '../../constants/auth/auth.outcomes'
import { HashUtils } from '../../utils/hash'
import { TokenUtils } from '../../utils/token'
import * as S from '../../schemas/auth/user.auth.schema'

export class UserAuthService {
  private readonly userRepo = new UserRepository()
  private readonly pendingRepo = new PendingUserRepository()
  private readonly smsService = new SmsService()
  private readonly tokenService = new UserTokenService()

  async signUp(data: S.UserSignUpBody) {
    const hardConflicts = await this.userRepo.findConflictingFields(
      data.email,
      data.username,
      data.phoneNumber,
    )
    if (hardConflicts.length > 0)
      throw AppError.Conflict(
        AuthOutcomes.USER_CONFLICT.code,
        AuthOutcomes.USER_CONFLICT.message,
        { fields: hardConflicts },
      )

    const softConflicts = await this.pendingRepo.findConflictingFields(
      data.email,
      data.username,
      data.phoneNumber,
    )
    if (softConflicts.length > 0)
      throw AppError.Conflict(
        AuthOutcomes.USER_PENDING_CONFLICT.code,
        AuthOutcomes.USER_PENDING_CONFLICT.message,
        { fields: softConflicts },
      )

    const hashed = await HashUtils.hashPassword(data.password)
    return this.pendingRepo.pendingUserUpsertByPhoneNumber(
      data.phoneNumber,
      data.username,
      data.email,
      data.fullName,
      hashed,
    )
  }

  async updatePendingPhone(id: string, phone: string) {
    const conflict = await this.userRepo.findOne({ phoneNumber: phone })
    if (conflict)
      throw AppError.Conflict(
        AuthOutcomes.USER_CONFLICT.code,
        AuthOutcomes.USER_CONFLICT.message,
      )

    const updated = await this.pendingRepo.updateById(id, {
      phoneNumber: phone,
    })
    if (!updated)
      throw AppError.BadRequest(
        AuthOutcomes.USER_PENDING_NOT_FOUND.code,
        AuthOutcomes.USER_PENDING_NOT_FOUND.message,
      )
    return updated
  }

  async sendUserSms(phone: string) {
    const pending = await this.pendingRepo.findOne({ phoneNumber: phone })
    if (!pending)
      throw AppError.BadRequest(
        AuthOutcomes.USER_PENDING_NOT_FOUND.code,
        AuthOutcomes.USER_PENDING_NOT_FOUND.message,
      )

    return this.smsService.sendVerificationCode(phone)
  }

  async verifySms(phone: string, code: string, device: string) {
    const pending = await this.pendingRepo.findOne({ phoneNumber: phone })
    if (!pending)
      throw AppError.BadRequest(
        AuthOutcomes.USER_PENDING_NOT_FOUND.code,
        AuthOutcomes.USER_PENDING_NOT_FOUND.message,
      )

    await this.smsService.checkVerificationCode(phone, code)

    const session = await mongoose.startSession()
    try {
      session.startTransaction()
      const user = await this.userRepo.create(
        {
          username: pending.username,
          email: pending.email,
          phoneNumber: pending.phoneNumber,
          password: pending.password,
          fullName: pending.fullName,
        },
        session,
      )
      await this.pendingRepo.deleteOne({ _id: pending._id }, { session })
      await session.commitTransaction()
      return {
        user,
        tokens: await this.tokenService.issueSession(user, device),
      }
    } catch (e) {
      await session.abortTransaction()
      throw e
    } finally {
      session.endSession()
    }
  }

  private static readonly LOCKOUT_THRESHOLDS = [
    { attempts: 5, lockoutMs: 1 * 60 * 1000 },
    { attempts: 8, lockoutMs: 5 * 60 * 1000 },
    { attempts: 11, lockoutMs: 15 * 60 * 1000 },
    { attempts: 14, lockoutMs: 60 * 60 * 1000 },
  ]

  private getLockoutDuration(attempts: number): number | null {
    for (let i = UserAuthService.LOCKOUT_THRESHOLDS.length - 1; i >= 0; i--) {
      if (attempts >= UserAuthService.LOCKOUT_THRESHOLDS[i].attempts)
        return UserAuthService.LOCKOUT_THRESHOLDS[i].lockoutMs
    }
    return null
  }

  async login(id: string, pass: string, device: string) {
    const user = await this.userRepo.findUserByAnyIdentifier(id)

    if (user?.lockedUntil && user.lockedUntil > new Date())
      throw AppError.TooManyRequests(
        AuthOutcomes.ACCOUNT_LOCKED.code,
        AuthOutcomes.ACCOUNT_LOCKED.message,
      )

    const valid = user ? await HashUtils.compare(pass, user.password) : false

    if (!user || !valid) {
      if (user) {
        const attempts = user.failedLoginAttempts + 1
        const lockoutMs = this.getLockoutDuration(attempts)
        await this.userRepo.updateById(user._id.toString(), {
          failedLoginAttempts: attempts,
          lockedUntil: lockoutMs
            ? new Date(Date.now() + lockoutMs)
            : null,
        })
      }
      throw AppError.Unauthorized(
        AuthOutcomes.CREDENTIALS_INVALID.code,
        AuthOutcomes.CREDENTIALS_INVALID.message,
      )
    }

    if (user.failedLoginAttempts > 0) {
      await this.userRepo.updateById(user._id.toString(), {
        failedLoginAttempts: 0,
        lockedUntil: null,
      })
    }

    return { user, tokens: await this.tokenService.issueSession(user, device) }
  }

  async getUserProfile(userId: string) {
    const user = await this.userRepo.findById(userId)
    if (!user)
      throw AppError.Unauthorized(
        AuthOutcomes.USER_NOT_FOUND.code,
        AuthOutcomes.USER_NOT_FOUND.message,
      )
    return user
  }

  async refresh(userId: string, token: string, device: string) {
    return this.tokenService.rotateSession(userId, token, device)
  }

  async initiatePasswordReset(identifier: string) {
    const user = await this.userRepo.findUserByAnyIdentifier(identifier)
    if (user) return this.smsService.sendVerificationCode(user.phoneNumber)
    return {}
  }

  async verifyPasswordReset(
    identifier: string,
    code: string,
    deviceId: string,
  ) {
    const user = await this.userRepo.findUserByAnyIdentifier(identifier)
    if (!user)
      throw AppError.Unauthorized(
        AuthOutcomes.CREDENTIALS_INVALID.code,
        AuthOutcomes.CREDENTIALS_INVALID.message,
      )
    await this.smsService.checkVerificationCode(user.phoneNumber, code)
    return TokenUtils.createPasswordResetToken({
      id: user._id.toString(),
      deviceId,
      purpose: 'password_reset',
    })
  }

  async finalizePasswordReset(
    resetToken: string,
    pass: string,
    deviceId: string,
  ) {
    const decoded = TokenUtils.verifyPasswordResetToken(resetToken) as any
    if (decoded?.purpose !== 'password_reset')
      throw AppError.Unauthorized(
        AuthOutcomes.RESET_TOKEN_INVALID.code,
        AuthOutcomes.RESET_TOKEN_INVALID.message,
      )
    if (decoded.deviceId !== deviceId)
      throw AppError.Forbidden(
        AuthOutcomes.DEVICE_MISMATCH.code,
        AuthOutcomes.DEVICE_MISMATCH.message,
      )

    const hashed = await HashUtils.hashPassword(pass)
    await this.userRepo.updateById(decoded.id, { password: hashed })
    await this.tokenService.revokeAllUserSessions(decoded.id)
  }

  async logout(userId: string, deviceId: string) {
    await this.tokenService.revokeSession(userId, deviceId)
  }
}
