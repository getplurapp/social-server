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

import mongoose from 'mongoose'
import { VendorUserService } from '../../src/services/vendor/vendor.user.service'
import { AppError } from '../../src/utils/appError'
import {
  VALID_VENDOR_ID,
  VALID_VENDOR_USER_ID,
  mockVendorDocument,
  mockVendorUserDocument,
  createVendorUserData,
} from '../__fixtures__/vendor.fixture'

jest.mock('../../src/repositories/vendor.user.repository')
jest.mock('../../src/repositories/vendor.repository')
jest.mock('../../src/services/email.service')
jest.mock('../../src/utils/hash')
jest.mock('../../src/utils/email')

import { VendorUserRepository } from '../../src/repositories/vendor.user.repository'
import { VendorRepository } from '../../src/repositories/vendor.repository'
import { EmailService } from '../../src/services/email.service'
import { HashUtils } from '../../src/utils/hash'
import { EmailUtils } from '../../src/utils/email'

describe('VendorUserService', () => {
  let service: VendorUserService
  let mockUserRepo: jest.Mocked<VendorUserRepository>
  let mockVendorRepo: jest.Mocked<VendorRepository>
  let mockEmailService: jest.Mocked<EmailService>

  beforeEach(() => {
    demoModeFlag = false
    service = new VendorUserService()
    mockUserRepo = (service as any).userRepo
    mockVendorRepo = (service as any).vendorRepo
    mockEmailService = (service as any).emailService
  })

  describe('createUser', () => {
    it('should create user with hashed temp password and send email', async () => {
      mockUserRepo.findByEmail.mockResolvedValue(null)
      ;(EmailUtils.generateTempPassword as jest.Mock).mockReturnValue('TempPass!')
      ;(HashUtils.hashPassword as jest.Mock).mockResolvedValue('hashed:temp')
      const created = {
        ...mockVendorUserDocument,
        name: createVendorUserData.name,
        email: createVendorUserData.email,
        permissions: createVendorUserData.permissions,
        toObject() { return { ...this } },
      }
      mockUserRepo.create.mockResolvedValue(created as any)
      mockEmailService.sendWelcome.mockResolvedValue(undefined)

      const result = await service.createUser(VALID_VENDOR_ID, createVendorUserData)

      expect(mockUserRepo.create).toHaveBeenCalledWith(
        expect.objectContaining({
          name: createVendorUserData.name,
          email: createVendorUserData.email,
          password: 'hashed:temp',
          mustChangePassword: true,
        }),
      )
      expect(mockEmailService.sendWelcome).toHaveBeenCalled()
      expect(result).not.toHaveProperty('password')
      expect(result).not.toHaveProperty('demoTempPassword')
    })

    it('should include demoTempPassword in demo mode', async () => {
      demoModeFlag = true
      mockUserRepo.findByEmail.mockResolvedValue(null)
      ;(EmailUtils.generateTempPassword as jest.Mock).mockReturnValue('TempPass!')
      ;(HashUtils.hashPassword as jest.Mock).mockResolvedValue('hashed:temp')
      const created = {
        ...mockVendorUserDocument,
        name: createVendorUserData.name,
        email: createVendorUserData.email,
        permissions: createVendorUserData.permissions,
        toObject() { return { ...this } },
      }
      mockUserRepo.create.mockResolvedValue(created as any)
      mockEmailService.sendWelcome.mockResolvedValue(undefined)

      const result: any = await service.createUser(VALID_VENDOR_ID, createVendorUserData)

      expect(result.demoTempPassword).toBe('TempPass!')
      expect(result).not.toHaveProperty('password')
    })

    it('should throw Conflict when email already exists', async () => {
      mockUserRepo.findByEmail.mockResolvedValue(mockVendorUserDocument as any)

      await expect(
        service.createUser(VALID_VENDOR_ID, createVendorUserData),
      ).rejects.toMatchObject({ statusCode: 409 })
    })
  })

  describe('listUsers', () => {
    it('should return users without passwords', async () => {
      const users = [
        { ...mockVendorUserDocument, toObject() { return { ...this } } },
      ]
      mockUserRepo.find.mockResolvedValue(users as any)

      const result = await service.listUsers(VALID_VENDOR_ID)

      expect(result[0]).not.toHaveProperty('password')
    })
  })

  describe('updateUser', () => {
    it('should update user when not owner', async () => {
      const nonOwnerUser = {
        ...mockVendorUserDocument,
        _id: new mongoose.Types.ObjectId(),
        vendorId: new mongoose.Types.ObjectId(VALID_VENDOR_ID),
        toObject() { return { ...this } },
      }
      mockUserRepo.findById.mockResolvedValue(nonOwnerUser as any)
      mockVendorRepo.findById.mockResolvedValue({
        ...mockVendorDocument,
        ownerId: new mongoose.Types.ObjectId(), // different from user
      } as any)
      mockUserRepo.updateById.mockResolvedValue(nonOwnerUser as any)

      const result = await service.updateUser(
        VALID_VENDOR_ID,
        nonOwnerUser._id.toString(),
        { name: 'Updated Name' },
      )

      expect(result).not.toHaveProperty('password')
    })

    it('should throw NotFound when user not in vendor', async () => {
      mockUserRepo.findById.mockResolvedValue({
        ...mockVendorUserDocument,
        vendorId: new mongoose.Types.ObjectId(), // different vendor
      } as any)

      await expect(
        service.updateUser(VALID_VENDOR_ID, 'some-id', { name: 'X' }),
      ).rejects.toMatchObject({ statusCode: 404 })
    })

    it('should throw Forbidden when trying to update owner', async () => {
      const ownerId = new mongoose.Types.ObjectId()
      const ownerUser = {
        ...mockVendorUserDocument,
        _id: ownerId,
        vendorId: new mongoose.Types.ObjectId(VALID_VENDOR_ID),
      }
      mockUserRepo.findById.mockResolvedValue(ownerUser as any)
      mockVendorRepo.findById.mockResolvedValue({
        ...mockVendorDocument,
        ownerId,
      } as any)

      await expect(
        service.updateUser(VALID_VENDOR_ID, ownerId.toString(), { name: 'X' }),
      ).rejects.toMatchObject({ statusCode: 403 })
    })
  })

  describe('deactivateUser', () => {
    it('should set isActive to false', async () => {
      const userId = new mongoose.Types.ObjectId()
      mockUserRepo.findById.mockResolvedValue({
        ...mockVendorUserDocument,
        _id: userId,
        vendorId: new mongoose.Types.ObjectId(VALID_VENDOR_ID),
      } as any)
      mockVendorRepo.findById.mockResolvedValue({
        ...mockVendorDocument,
        ownerId: new mongoose.Types.ObjectId(), // not the same user
      } as any)
      mockUserRepo.updateById.mockResolvedValue(null)

      await service.deactivateUser(VALID_VENDOR_ID, userId.toString())

      expect(mockUserRepo.updateById).toHaveBeenCalledWith(userId.toString(), { isActive: false })
    })

    it('should throw Forbidden when trying to deactivate owner', async () => {
      const ownerId = new mongoose.Types.ObjectId()
      mockUserRepo.findById.mockResolvedValue({
        ...mockVendorUserDocument,
        _id: ownerId,
        vendorId: new mongoose.Types.ObjectId(VALID_VENDOR_ID),
      } as any)
      mockVendorRepo.findById.mockResolvedValue({
        ...mockVendorDocument,
        ownerId,
      } as any)

      await expect(
        service.deactivateUser(VALID_VENDOR_ID, ownerId.toString()),
      ).rejects.toMatchObject({ statusCode: 403 })
    })
  })

  describe('reactivateUser', () => {
    it('should set isActive to true', async () => {
      const userId = new mongoose.Types.ObjectId()
      mockUserRepo.findById.mockResolvedValue({
        ...mockVendorUserDocument,
        _id: userId,
        vendorId: new mongoose.Types.ObjectId(VALID_VENDOR_ID),
        isActive: false,
      } as any)
      mockUserRepo.updateById.mockResolvedValue(null)

      await service.reactivateUser(VALID_VENDOR_ID, userId.toString())

      expect(mockUserRepo.updateById).toHaveBeenCalledWith(userId.toString(), { isActive: true })
    })
  })
})
