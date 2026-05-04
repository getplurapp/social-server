import mongoose from 'mongoose'
import { VendorUserRepository } from '../../repositories/vendor.user.repository'
import { VendorRepository } from '../../repositories/vendor.repository'
import { EmailService } from '../email.service'
import { EmailUtils } from '../../utils/email'
import { HashUtils } from '../../utils/hash'
import { AppError } from '../../utils/appError'
import { AppConfig } from '../../config/app.config'
import { VendorAuthOutcomes } from '../../constants/auth/vendor.auth.outcomes'
import { CreateVendorUserBody, UpdateVendorUserBody } from '../../schemas/vendor/vendor.user.schema'

export class VendorUserService {
  private readonly userRepo = new VendorUserRepository()
  private readonly vendorRepo = new VendorRepository()
  private readonly emailService = new EmailService()

  private async isOwner(vendorId: string, userId: string): Promise<boolean> {
    const vendor = await this.vendorRepo.findById(vendorId)
    return vendor?.ownerId.toString() === userId
  }

  async createUser(vendorId: string, data: CreateVendorUserBody) {
    const existing = await this.userRepo.findByEmail(data.email)
    if (existing) {
      throw AppError.Conflict(
        VendorAuthOutcomes.EMAIL_CONFLICT.code,
        VendorAuthOutcomes.EMAIL_CONFLICT.message,
      )
    }

    const tempPassword = EmailUtils.generateTempPassword()
    const hashed = await HashUtils.hashPassword(tempPassword)

    const user = await this.userRepo.create({
      name: data.name,
      email: data.email,
      password: hashed,
      vendorId: new mongoose.Types.ObjectId(vendorId),
      permissions: data.permissions,
      mustChangePassword: true,
    })

    await this.emailService.sendWelcome(user.email, user.name, tempPassword)

    const { password: _, ...userData } = user.toObject()
    return AppConfig.demoMode
      ? { ...userData, demoTempPassword: tempPassword }
      : userData
  }

  async listUsers(vendorId: string) {
    const users = await this.userRepo.find({ vendorId: new mongoose.Types.ObjectId(vendorId) })
    return users.map((u) => {
      const { password: _, ...userData } = u.toObject()
      return userData
    })
  }

  async updateUser(vendorId: string, userId: string, updates: UpdateVendorUserBody) {
    const user = await this.userRepo.findById(userId)
    if (!user || user.vendorId.toString() !== vendorId) {
      throw AppError.NotFound(
        VendorAuthOutcomes.USER_NOT_FOUND.code,
        VendorAuthOutcomes.USER_NOT_FOUND.message,
      )
    }

    if (await this.isOwner(vendorId, userId)) {
      throw AppError.Forbidden(
        VendorAuthOutcomes.OWNER_PROTECTED.code,
        VendorAuthOutcomes.OWNER_PROTECTED.message,
      )
    }

    const updated = await this.userRepo.updateById(userId, updates)
    if (!updated) {
      throw AppError.NotFound(
        VendorAuthOutcomes.USER_NOT_FOUND.code,
        VendorAuthOutcomes.USER_NOT_FOUND.message,
      )
    }

    const { password: _, ...userData } = updated.toObject()
    return userData
  }

  async deactivateUser(vendorId: string, userId: string) {
    const user = await this.userRepo.findById(userId)
    if (!user || user.vendorId.toString() !== vendorId) {
      throw AppError.NotFound(
        VendorAuthOutcomes.USER_NOT_FOUND.code,
        VendorAuthOutcomes.USER_NOT_FOUND.message,
      )
    }

    if (await this.isOwner(vendorId, userId)) {
      throw AppError.Forbidden(
        VendorAuthOutcomes.OWNER_PROTECTED.code,
        VendorAuthOutcomes.OWNER_PROTECTED.message,
      )
    }

    await this.userRepo.updateById(userId, { isActive: false })
  }

  async reactivateUser(vendorId: string, userId: string) {
    const user = await this.userRepo.findById(userId)
    if (!user || user.vendorId.toString() !== vendorId) {
      throw AppError.NotFound(
        VendorAuthOutcomes.USER_NOT_FOUND.code,
        VendorAuthOutcomes.USER_NOT_FOUND.message,
      )
    }

    await this.userRepo.updateById(userId, { isActive: true })
  }
}
