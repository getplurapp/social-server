import '../../tests/__mocks__/logger.mock'

process.env.TWILIO_ACCOUNT_SID = 'AC_test'
process.env.TWILIO_AUTH_TOKEN = 'test_token'
process.env.TWILIO_VERIFY_SERVICE_SID = 'VA_test'

jest.mock('twilio', () => {
  const mockCreate = jest.fn()
  const mockCheckCreate = jest.fn()
  return {
    Twilio: jest.fn().mockImplementation(() => ({
      verify: {
        v2: {
          services: jest.fn().mockReturnValue({
            verifications: { create: mockCreate },
            verificationChecks: { create: mockCheckCreate },
          }),
        },
      },
    })),
    __mockCreate: mockCreate,
    __mockCheckCreate: mockCheckCreate,
  }
})

let demoModeFlag = false
jest.mock('../../src/config/app.config', () => ({
  AppConfig: {
    get demoMode() {
      return demoModeFlag
    },
    twilio: {
      accountSid: 'AC_test',
      authToken: 'test_token',
      verifyServiceSid: 'VA_test',
    },
    postmark: {
      token: 'test-postmark-token',
      fromEmail: 'noreply@example.com',
    },
  },
}))

import { SmsService } from '../../src/services/sms.service'
import { AppError } from '../../src/utils/appError'

const twilio = require('twilio')

describe('SmsService', () => {
  let service: SmsService
  let mockCreate: jest.Mock
  let mockCheckCreate: jest.Mock

  beforeEach(() => {
    demoModeFlag = false
    service = new SmsService()
    mockCreate = twilio.__mockCreate
    mockCheckCreate = twilio.__mockCheckCreate
    mockCreate.mockReset()
    mockCheckCreate.mockReset()
  })

  describe('sendVerificationCode', () => {
    it('should format 10-digit US number and call Twilio', async () => {
      mockCreate.mockResolvedValue({ sid: 'VE123' })

      await service.sendVerificationCode('5551234567')

      expect(mockCreate).toHaveBeenCalledWith({ to: '+15551234567', channel: 'sms' })
    })

    it('should format 11-digit US number starting with 1', async () => {
      mockCreate.mockResolvedValue({ sid: 'VE123' })

      await service.sendVerificationCode('15551234567')

      expect(mockCreate).toHaveBeenCalledWith({ to: '+15551234567', channel: 'sms' })
    })

    it('should throw BadRequest for invalid phone format', async () => {
      await expect(service.sendVerificationCode('123')).rejects.toMatchObject({
        statusCode: 400,
        code: 'AUTH:INVALID_PHONE_FORMAT',
      })
    })

    it('should throw TooManyRequests on Twilio rate limit (60203)', async () => {
      mockCreate.mockRejectedValue({ code: 60203 })

      await expect(service.sendVerificationCode('5551234567')).rejects.toMatchObject({
        statusCode: 429,
      })
    })

    it('should throw Internal on other Twilio errors', async () => {
      mockCreate.mockRejectedValue({ code: 99999 })

      await expect(service.sendVerificationCode('5551234567')).rejects.toBeInstanceOf(AppError)
    })

    it('should not include demoCode when not in demo mode', async () => {
      mockCreate.mockResolvedValue({ sid: 'VE123' })

      const result = await service.sendVerificationCode('5551234567')

      expect(result).toEqual({})
    })
  })

  describe('checkVerificationCode', () => {
    it('should return true when status is approved', async () => {
      mockCheckCreate.mockResolvedValue({ status: 'approved' })

      const result = await service.checkVerificationCode('5551234567', '123456')

      expect(result).toBe(true)
    })

    it('should throw BadRequest when code is wrong (status != approved)', async () => {
      mockCheckCreate.mockResolvedValue({ status: 'pending' })

      await expect(
        service.checkVerificationCode('5551234567', '000000'),
      ).rejects.toMatchObject({
        statusCode: 400,
        code: 'AUTH:SMS_INVALID_CODE',
      })
    })

    it('should throw BadRequest when no pending verification', async () => {
      mockCheckCreate.mockRejectedValue(new Error('Not found'))

      await expect(
        service.checkVerificationCode('5551234567', '123456'),
      ).rejects.toMatchObject({
        statusCode: 400,
        code: 'AUTH:SMS_SESSION_EXPIRED',
      })
    })
  })

  describe('demo mode', () => {
    beforeEach(() => {
      demoModeFlag = true
      service = new SmsService()
    })

    it('should return a 6-digit demoCode and not call Twilio', async () => {
      const result = await service.sendVerificationCode('5551234567')

      expect(result.demoCode).toMatch(/^\d{6}$/)
      expect(mockCreate).not.toHaveBeenCalled()
    })

    it('should validate the previously issued code without calling Twilio', async () => {
      const { demoCode } = await service.sendVerificationCode('5551234567')

      const ok = await service.checkVerificationCode('5551234567', demoCode!)

      expect(ok).toBe(true)
      expect(mockCheckCreate).not.toHaveBeenCalled()
    })

    it('should reject a wrong code', async () => {
      await service.sendVerificationCode('5551234567')

      await expect(
        service.checkVerificationCode('5551234567', '000000'),
      ).rejects.toMatchObject({
        statusCode: 400,
        code: 'AUTH:SMS_INVALID_CODE',
      })
    })

    it('should reject reuse of a code that was already verified', async () => {
      const { demoCode } = await service.sendVerificationCode('5551234567')
      await service.checkVerificationCode('5551234567', demoCode!)

      await expect(
        service.checkVerificationCode('5551234567', demoCode!),
      ).rejects.toMatchObject({
        statusCode: 400,
        code: 'AUTH:SMS_INVALID_CODE',
      })
    })

    it('should still validate phone format', async () => {
      await expect(service.sendVerificationCode('123')).rejects.toMatchObject({
        statusCode: 400,
        code: 'AUTH:INVALID_PHONE_FORMAT',
      })
    })
  })
})
