import '../../tests/__mocks__/logger.mock'

process.env.ACCESS_TOKEN_SECRET = 'test-access-secret'
process.env.REFRESH_TOKEN_SECRET = 'test-refresh-secret'
process.env.PASSWORD_RESET_TOKEN_SECRET = 'test-reset-secret'

let demoModeFlag = false
jest.mock('../../src/config/app.config', () => ({
  AppConfig: {
    get demoMode() {
      return demoModeFlag
    },
    twilio: { accountSid: '', authToken: '', verifyServiceSid: '' },
    postmark: { token: '', fromEmail: 'noreply@example.com' },
  },
}))

import { UserAuthService } from '../../src/services/user/user.auth.service'
import { AppError } from '../../src/utils/appError'
import {
  validSignUpData,
  mockUserDocument,
  mockPendingUserDocument,
  mockTokens,
  VALID_DEVICE_ID,
} from '../__fixtures__/user.fixture'

// Mock dependencies
jest.mock('../../src/repositories/user.repository')
jest.mock('../../src/repositories/pending.user.repository')
jest.mock('../../src/services/sms.service')
jest.mock('../../src/services/user/user.token.service')
jest.mock('../../src/utils/hash')
jest.mock('mongoose', () => {
  const actual = jest.requireActual('mongoose')
  return {
    ...actual,
    startSession: jest.fn().mockResolvedValue({
      startTransaction: jest.fn(),
      commitTransaction: jest.fn(),
      abortTransaction: jest.fn(),
      endSession: jest.fn(),
    }),
  }
})

import { UserRepository } from '../../src/repositories/user.repository'
import { PendingUserRepository } from '../../src/repositories/pending.user.repository'
import { SmsService } from '../../src/services/sms.service'
import { UserTokenService } from '../../src/services/user/user.token.service'
import { HashUtils } from '../../src/utils/hash'

describe('UserAuthService', () => {
  let service: UserAuthService
  let mockUserRepo: jest.Mocked<UserRepository>
  let mockPendingRepo: jest.Mocked<PendingUserRepository>
  let mockSmsService: jest.Mocked<SmsService>
  let mockTokenService: jest.Mocked<UserTokenService>

  beforeEach(() => {
    demoModeFlag = false
    service = new UserAuthService()
    mockUserRepo = (service as any).userRepo
    mockPendingRepo = (service as any).pendingRepo
    mockSmsService = (service as any).smsService
    mockTokenService = (service as any).tokenService
  })

  describe('signUp', () => {
    it('should create pending user when no conflicts', async () => {
      mockUserRepo.findConflictingFields.mockResolvedValue([])
      mockPendingRepo.findConflictingFields.mockResolvedValue([])
      ;(HashUtils.hashPassword as jest.Mock).mockResolvedValue('hashed:pw')
      mockPendingRepo.pendingUserUpsertByPhoneNumber.mockResolvedValue(mockPendingUserDocument as any)

      const result = await service.signUp(validSignUpData)

      expect(HashUtils.hashPassword).toHaveBeenCalledWith(validSignUpData.password)
      expect(mockPendingRepo.pendingUserUpsertByPhoneNumber).toHaveBeenCalledWith(
        validSignUpData.phoneNumber,
        validSignUpData.username,
        validSignUpData.email,
        validSignUpData.fullName,
        'hashed:pw',
      )
      expect(result).toEqual(mockPendingUserDocument)
    })

    it('should throw Conflict when user fields exist in users collection', async () => {
      mockUserRepo.findConflictingFields.mockResolvedValue(['email'])

      await expect(service.signUp(validSignUpData)).rejects.toThrow(AppError)
      await expect(service.signUp(validSignUpData)).rejects.toMatchObject({
        statusCode: 409,
        code: 'AUTH:USER_CONFLICT',
      })
    })

    it('should throw Conflict when user fields exist in pending collection', async () => {
      mockUserRepo.findConflictingFields.mockResolvedValue([])
      mockPendingRepo.findConflictingFields.mockResolvedValue(['username'])

      await expect(service.signUp(validSignUpData)).rejects.toMatchObject({
        statusCode: 409,
        code: 'AUTH:USER_PENDING_CONFLICT',
      })
    })
  })

  describe('updatePendingPhone', () => {
    it('should update phone when no conflict', async () => {
      mockUserRepo.findOne.mockResolvedValue(null)
      mockPendingRepo.updateById.mockResolvedValue(mockPendingUserDocument as any)

      const result = await service.updatePendingPhone('pending-id', '5559876543')
      expect(result).toEqual(mockPendingUserDocument)
    })

    it('should throw Conflict when phone already taken', async () => {
      mockUserRepo.findOne.mockResolvedValue(mockUserDocument as any)

      await expect(service.updatePendingPhone('id', '5551234567')).rejects.toMatchObject({
        statusCode: 409,
      })
    })

    it('should throw BadRequest when pending user not found', async () => {
      mockUserRepo.findOne.mockResolvedValue(null)
      mockPendingRepo.updateById.mockResolvedValue(null)

      await expect(service.updatePendingPhone('bad-id', '5559999999')).rejects.toMatchObject({
        statusCode: 400,
      })
    })
  })

  describe('sendUserSms', () => {
    it('should send SMS when pending user exists', async () => {
      mockPendingRepo.findOne.mockResolvedValue(mockPendingUserDocument as any)
      mockSmsService.sendVerificationCode.mockResolvedValue({} as any)

      await service.sendUserSms('5551234567')

      expect(mockSmsService.sendVerificationCode).toHaveBeenCalledWith('5551234567')
    })

    it('should propagate demoCode from sms service', async () => {
      mockPendingRepo.findOne.mockResolvedValue(mockPendingUserDocument as any)
      mockSmsService.sendVerificationCode.mockResolvedValue({ demoCode: '123456' } as any)

      const result = await service.sendUserSms('5551234567')

      expect(result).toEqual({ demoCode: '123456' })
    })

    it('should throw BadRequest when no pending user', async () => {
      mockPendingRepo.findOne.mockResolvedValue(null)

      await expect(service.sendUserSms('5550000000')).rejects.toMatchObject({
        statusCode: 400,
      })
    })
  })

  describe('login', () => {
    it('should return user and tokens on success', async () => {
      mockUserRepo.findUserByAnyIdentifier.mockResolvedValue(mockUserDocument as any)
      ;(HashUtils.compare as jest.Mock).mockResolvedValue(true)
      mockTokenService.issueSession.mockResolvedValue(mockTokens)

      const result = await service.login('test@example.com', 'pass', VALID_DEVICE_ID)

      expect(result.user).toEqual(mockUserDocument)
      expect(result.tokens).toEqual(mockTokens)
    })

    it('should throw Unauthorized on wrong password', async () => {
      mockUserRepo.findUserByAnyIdentifier.mockResolvedValue(mockUserDocument as any)
      ;(HashUtils.compare as jest.Mock).mockResolvedValue(false)
      mockUserRepo.updateById.mockResolvedValue(null)

      await expect(
        service.login('test@example.com', 'wrong', VALID_DEVICE_ID),
      ).rejects.toMatchObject({ statusCode: 401 })
    })

    it('should throw Unauthorized when user not found', async () => {
      mockUserRepo.findUserByAnyIdentifier.mockResolvedValue(null)

      await expect(
        service.login('nobody@x.com', 'pass', VALID_DEVICE_ID),
      ).rejects.toMatchObject({ statusCode: 401 })
    })

    it('should throw TooManyRequests when account is locked', async () => {
      const lockedUser = {
        ...mockUserDocument,
        lockedUntil: new Date(Date.now() + 60000),
      }
      mockUserRepo.findUserByAnyIdentifier.mockResolvedValue(lockedUser as any)

      await expect(
        service.login('test@example.com', 'pass', VALID_DEVICE_ID),
      ).rejects.toMatchObject({ statusCode: 429 })
    })

    it('should increment failed attempts on wrong password', async () => {
      mockUserRepo.findUserByAnyIdentifier.mockResolvedValue(mockUserDocument as any)
      ;(HashUtils.compare as jest.Mock).mockResolvedValue(false)
      mockUserRepo.updateById.mockResolvedValue(null)

      await expect(
        service.login('test@example.com', 'wrong', VALID_DEVICE_ID),
      ).rejects.toThrow()

      expect(mockUserRepo.updateById).toHaveBeenCalledWith(
        mockUserDocument._id.toString(),
        expect.objectContaining({ failedLoginAttempts: 1 }),
      )
    })

    it('should reset failed attempts on successful login', async () => {
      const userWith3Failures = { ...mockUserDocument, failedLoginAttempts: 3 }
      mockUserRepo.findUserByAnyIdentifier.mockResolvedValue(userWith3Failures as any)
      ;(HashUtils.compare as jest.Mock).mockResolvedValue(true)
      mockTokenService.issueSession.mockResolvedValue(mockTokens)

      await service.login('test@example.com', 'pass', VALID_DEVICE_ID)

      expect(mockUserRepo.updateById).toHaveBeenCalledWith(
        mockUserDocument._id.toString(),
        { failedLoginAttempts: 0, lockedUntil: null },
      )
    })
  })

  describe('logout', () => {
    it('should revoke session', async () => {
      mockTokenService.revokeSession.mockResolvedValue(undefined)

      await service.logout('user-1', VALID_DEVICE_ID)

      expect(mockTokenService.revokeSession).toHaveBeenCalledWith('user-1', VALID_DEVICE_ID)
    })
  })

  describe('refresh', () => {
    it('should delegate to token service', async () => {
      mockTokenService.rotateSession.mockResolvedValue(mockTokens)

      const result = await service.refresh('user-1', 'old-token', VALID_DEVICE_ID)

      expect(mockTokenService.rotateSession).toHaveBeenCalledWith('user-1', 'old-token', VALID_DEVICE_ID)
      expect(result).toEqual(mockTokens)
    })
  })

  describe('initiatePasswordReset', () => {
    it('should send SMS when user is found', async () => {
      mockUserRepo.findUserByAnyIdentifier.mockResolvedValue(mockUserDocument as any)
      mockSmsService.sendVerificationCode.mockResolvedValue({} as any)

      await service.initiatePasswordReset('test@example.com')

      expect(mockSmsService.sendVerificationCode).toHaveBeenCalledWith(mockUserDocument.phoneNumber)
    })

    it('should propagate demoCode when user is found in demo mode', async () => {
      mockUserRepo.findUserByAnyIdentifier.mockResolvedValue(mockUserDocument as any)
      mockSmsService.sendVerificationCode.mockResolvedValue({ demoCode: '654321' } as any)

      const result = await service.initiatePasswordReset('test@example.com')

      expect(result).toEqual({ demoCode: '654321' })
    })

    it('should silently succeed (return empty object) when user not found', async () => {
      mockUserRepo.findUserByAnyIdentifier.mockResolvedValue(null)

      await expect(service.initiatePasswordReset('nobody@x.com')).resolves.toEqual({})
      expect(mockSmsService.sendVerificationCode).not.toHaveBeenCalled()
    })
  })
})
