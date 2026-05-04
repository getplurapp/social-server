import '../../tests/__mocks__/logger.mock'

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

import { VendorOnboardingService } from '../../src/services/vendor/vendor.onboarding.service'
import { AppError } from '../../src/utils/appError'
import { validOnboardingData } from '../__fixtures__/vendor.fixture'

jest.mock('../../src/repositories/vendor.repository')
jest.mock('../../src/repositories/vendor.user.repository')
jest.mock('../../src/services/email.service')
jest.mock('../../src/utils/hash')
jest.mock('../../src/utils/email')
jest.mock('mongoose', () => {
  const actual = jest.requireActual('mongoose')
  return {
    ...actual,
    startSession: jest.fn().mockResolvedValue({
      withTransaction: jest.fn(async (fn: Function) => fn()),
      endSession: jest.fn(),
    }),
    Types: actual.Types,
  }
})

import { VendorRepository } from '../../src/repositories/vendor.repository'
import { VendorUserRepository } from '../../src/repositories/vendor.user.repository'
import { EmailService } from '../../src/services/email.service'
import { HashUtils } from '../../src/utils/hash'
import { EmailUtils } from '../../src/utils/email'

describe('VendorOnboardingService', () => {
  let service: VendorOnboardingService
  let mockVendorRepo: jest.Mocked<VendorRepository>
  let mockUserRepo: jest.Mocked<VendorUserRepository>
  let mockEmailService: jest.Mocked<EmailService>

  beforeEach(() => {
    demoModeFlag = false
    service = new VendorOnboardingService()
    mockVendorRepo = (service as any).vendorRepo
    mockUserRepo = (service as any).userRepo
    mockEmailService = (service as any).emailService
  })

  describe('registerVendor', () => {
    it('should create vendor and owner user, then send welcome email', async () => {
      mockVendorRepo.findBySlug.mockResolvedValue(null)
      mockUserRepo.findByEmail.mockResolvedValue(null)
      ;(EmailUtils.generateTempPassword as jest.Mock).mockReturnValue('Temp123!')
      ;(HashUtils.hashPassword as jest.Mock).mockResolvedValue('hashed:temp')
      mockUserRepo.create.mockResolvedValue({} as any)
      mockVendorRepo.create.mockResolvedValue({} as any)
      mockEmailService.sendWelcome.mockResolvedValue(undefined)

      const result = await service.registerVendor(validOnboardingData)

      expect(result).toHaveProperty('vendorId')
      expect(result).toHaveProperty('ownerId')
      expect(mockUserRepo.create).toHaveBeenCalledWith(
        expect.objectContaining({
          name: validOnboardingData.ownerName,
          email: validOnboardingData.ownerEmail,
          permissions: ['ORG_ADMIN'],
          mustChangePassword: true,
        }),
        expect.anything(), // session
      )
      expect(mockEmailService.sendWelcome).toHaveBeenCalledWith(
        validOnboardingData.ownerEmail,
        validOnboardingData.ownerName,
        'Temp123!',
      )
      expect(result).not.toHaveProperty('demoTempPassword')
    })

    it('should include demoTempPassword in demo mode', async () => {
      demoModeFlag = true
      mockVendorRepo.findBySlug.mockResolvedValue(null)
      mockUserRepo.findByEmail.mockResolvedValue(null)
      ;(EmailUtils.generateTempPassword as jest.Mock).mockReturnValue('Temp123!')
      ;(HashUtils.hashPassword as jest.Mock).mockResolvedValue('hashed:temp')
      mockUserRepo.create.mockResolvedValue({} as any)
      mockVendorRepo.create.mockResolvedValue({} as any)
      mockEmailService.sendWelcome.mockResolvedValue(undefined)

      const result: any = await service.registerVendor(validOnboardingData)

      expect(result.demoTempPassword).toBe('Temp123!')
    })

    it('should throw Conflict when slug already exists', async () => {
      mockVendorRepo.findBySlug.mockResolvedValue({} as any)

      await expect(service.registerVendor(validOnboardingData)).rejects.toMatchObject({
        statusCode: 409,
        code: 'VENDOR_ONBOARDING:SLUG_CONFLICT',
      })
    })

    it('should throw Conflict when owner email already exists', async () => {
      mockVendorRepo.findBySlug.mockResolvedValue(null)
      mockUserRepo.findByEmail.mockResolvedValue({} as any)

      await expect(service.registerVendor(validOnboardingData)).rejects.toMatchObject({
        statusCode: 409,
        code: 'VENDOR_ONBOARDING:EMAIL_CONFLICT',
      })
    })
  })
})
