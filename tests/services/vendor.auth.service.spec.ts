import '../../tests/__mocks__/logger.mock'

process.env.ACCESS_TOKEN_SECRET = 'test-access-secret'
process.env.REFRESH_TOKEN_SECRET = 'test-refresh-secret'
process.env.PASSWORD_RESET_TOKEN_SECRET = 'test-reset-secret'
process.env.POSTMARK_SERVER_TOKEN = 'test-postmark-token'

let demoModeFlag = false
jest.mock('../../src/config/app.config', () => ({
  AppConfig: {
    get demoMode() {
      return demoModeFlag
    },
    twilio: { accountSid: '', authToken: '', verifyServiceSid: '' },
    postmark: { token: 'test-postmark-token', fromEmail: 'noreply@example.com' },
  },
}))

import { VendorAuthService } from '../../src/services/vendor/vendor.auth.service'
import { AppError } from '../../src/utils/appError'
import {
  mockVendorUserDocument,
  mockVendorUserMustChangePassword,
  mockVendorDocument,
  mockTokens,
  VALID_DEVICE_ID,
} from '../__fixtures__/vendor.fixture'

jest.mock('../../src/repositories/vendor.user.repository')
jest.mock('../../src/repositories/vendor.repository')
jest.mock('../../src/services/vendor/vendor.token.service')
jest.mock('../../src/services/email.service')
jest.mock('../../src/utils/hash')
jest.mock('../../src/utils/email')

import { VendorUserRepository } from '../../src/repositories/vendor.user.repository'
import { VendorRepository } from '../../src/repositories/vendor.repository'
import { VendorTokenService } from '../../src/services/vendor/vendor.token.service'
import { EmailService } from '../../src/services/email.service'
import { HashUtils } from '../../src/utils/hash'
import { EmailUtils } from '../../src/utils/email'

describe('VendorAuthService', () => {
  let service: VendorAuthService
  let mockUserRepo: jest.Mocked<VendorUserRepository>
  let mockVendorRepo: jest.Mocked<VendorRepository>
  let mockTokenService: jest.Mocked<VendorTokenService>
  let mockEmailService: jest.Mocked<EmailService>

  beforeEach(() => {
    demoModeFlag = false
    service = new VendorAuthService()
    mockUserRepo = (service as any).userRepo
    mockVendorRepo = (service as any).vendorRepo
    mockTokenService = (service as any).tokenService
    mockEmailService = (service as any).emailService
  })

  describe('login', () => {
    it('should return user and tokens for valid credentials', async () => {
      mockUserRepo.findByEmail.mockResolvedValue(mockVendorUserDocument as any)
      ;(HashUtils.compare as jest.Mock).mockResolvedValue(true)
      mockVendorRepo.findById.mockResolvedValue(mockVendorDocument as any)
      mockTokenService.issueSession.mockResolvedValue(mockTokens)

      const result = await service.login('owner@testcompany.com', 'pass', VALID_DEVICE_ID)

      expect(result.mustChangePassword).toBe(false)
      expect(result.tokens).toEqual(mockTokens)
    })

    it('should return mustChangePassword when flag is true', async () => {
      mockUserRepo.findByEmail.mockResolvedValue(mockVendorUserMustChangePassword as any)
      ;(HashUtils.compare as jest.Mock).mockResolvedValue(true)
      mockVendorRepo.findById.mockResolvedValue(mockVendorDocument as any)

      const result = await service.login('owner@testcompany.com', 'pass', VALID_DEVICE_ID)

      expect(result.mustChangePassword).toBe(true)
      expect(result.userId).toBe(mockVendorUserMustChangePassword._id.toString())
    })

    it('should throw Unauthorized for wrong password', async () => {
      mockUserRepo.findByEmail.mockResolvedValue(mockVendorUserDocument as any)
      ;(HashUtils.compare as jest.Mock).mockResolvedValue(false)
      mockUserRepo.updateById.mockResolvedValue(null)

      await expect(
        service.login('owner@testcompany.com', 'wrong', VALID_DEVICE_ID),
      ).rejects.toMatchObject({ statusCode: 401 })
    })

    it('should throw Forbidden when account is deactivated', async () => {
      const deactivated = { ...mockVendorUserDocument, isActive: false }
      mockUserRepo.findByEmail.mockResolvedValue(deactivated as any)
      ;(HashUtils.compare as jest.Mock).mockResolvedValue(true)

      await expect(
        service.login('owner@testcompany.com', 'pass', VALID_DEVICE_ID),
      ).rejects.toMatchObject({ statusCode: 403, code: 'VENDOR:ACCOUNT_DEACTIVATED' })
    })

    it('should throw Forbidden when org is suspended', async () => {
      mockUserRepo.findByEmail.mockResolvedValue(mockVendorUserDocument as any)
      ;(HashUtils.compare as jest.Mock).mockResolvedValue(true)
      mockVendorRepo.findById.mockResolvedValue({ ...mockVendorDocument, status: 'suspended' } as any)

      await expect(
        service.login('owner@testcompany.com', 'pass', VALID_DEVICE_ID),
      ).rejects.toMatchObject({ statusCode: 403, code: 'VENDOR:ORG_SUSPENDED' })
    })

    it('should throw TooManyRequests when account is locked', async () => {
      const locked = { ...mockVendorUserDocument, lockedUntil: new Date(Date.now() + 60000) }
      mockUserRepo.findByEmail.mockResolvedValue(locked as any)

      await expect(
        service.login('owner@testcompany.com', 'pass', VALID_DEVICE_ID),
      ).rejects.toMatchObject({ statusCode: 429 })
    })
  })

  describe('finalizeFirstLogin', () => {
    it('should hash new password and issue session', async () => {
      ;(HashUtils.hashPassword as jest.Mock).mockResolvedValue('new:hash')
      mockUserRepo.updateById.mockResolvedValue(mockVendorUserDocument as any)
      mockTokenService.issueSession.mockResolvedValue(mockTokens)

      const result = await service.finalizeFirstLogin('user-id', 'NewPass123!', VALID_DEVICE_ID)

      expect(HashUtils.hashPassword).toHaveBeenCalledWith('NewPass123!')
      expect(mockUserRepo.updateById).toHaveBeenCalledWith('user-id', {
        password: 'new:hash',
        mustChangePassword: false,
      })
      expect(result.tokens).toEqual(mockTokens)
    })

    it('should throw NotFound when user does not exist', async () => {
      ;(HashUtils.hashPassword as jest.Mock).mockResolvedValue('hash')
      mockUserRepo.updateById.mockResolvedValue(null)

      await expect(
        service.finalizeFirstLogin('bad-id', 'pass', VALID_DEVICE_ID),
      ).rejects.toMatchObject({ statusCode: 404 })
    })
  })

  describe('triggerManualReset', () => {
    it('should generate temp password and send email', async () => {
      mockUserRepo.findByEmail.mockResolvedValue(mockVendorUserDocument as any)
      ;(EmailUtils.generateTempPassword as jest.Mock).mockReturnValue('TempPass1!')
      ;(HashUtils.hashPassword as jest.Mock).mockResolvedValue('hashed:temp')
      mockUserRepo.updateById.mockResolvedValue(null)
      mockEmailService.sendPasswordReset.mockResolvedValue(undefined)

      const result = await service.triggerManualReset('owner@testcompany.com')

      expect(mockUserRepo.updateById).toHaveBeenCalledWith(
        mockVendorUserDocument._id.toString(),
        { password: 'hashed:temp', mustChangePassword: true },
      )
      expect(mockEmailService.sendPasswordReset).toHaveBeenCalledWith(
        'owner@testcompany.com',
        'TempPass1!',
      )
      expect(result).toEqual({})
    })

    it('should return demoTempPassword in demo mode', async () => {
      demoModeFlag = true
      mockUserRepo.findByEmail.mockResolvedValue(mockVendorUserDocument as any)
      ;(EmailUtils.generateTempPassword as jest.Mock).mockReturnValue('TempPass1!')
      ;(HashUtils.hashPassword as jest.Mock).mockResolvedValue('hashed:temp')
      mockUserRepo.updateById.mockResolvedValue(null)
      mockEmailService.sendPasswordReset.mockResolvedValue(undefined)

      const result = await service.triggerManualReset('owner@testcompany.com')

      expect(result).toEqual({ demoTempPassword: 'TempPass1!' })
    })

    it('should throw NotFound when user does not exist', async () => {
      mockUserRepo.findByEmail.mockResolvedValue(null)

      await expect(service.triggerManualReset('x@y.com')).rejects.toMatchObject({
        statusCode: 404,
      })
    })
  })

  describe('logout', () => {
    it('should revoke session', async () => {
      mockTokenService.revokeSession.mockResolvedValue(undefined)

      await service.logout('user-1', VALID_DEVICE_ID)

      expect(mockTokenService.revokeSession).toHaveBeenCalledWith('user-1', VALID_DEVICE_ID)
    })
  })
})
