import mongoose from 'mongoose'
import { VendorRepository } from '../../repositories/vendor.repository'
import { VendorUserRepository } from '../../repositories/vendor.user.repository'
import { EmailService } from '../email.service'
import { EmailUtils } from '../../utils/email'
import { HashUtils } from '../../utils/hash'
import { AppError } from '../../utils/appError'
import { AppConfig } from '../../config/app.config'
import { VendorOnboardingOutcomes } from '../../constants/vendor/vendor.onboarding.outcomes'
import { VendorOnboardingBody } from '../../schemas/vendor/vendor.onboarding.schema'

export class VendorOnboardingService {
  private readonly vendorRepo = new VendorRepository()
  private readonly userRepo = new VendorUserRepository()
  private readonly emailService = new EmailService()

  async registerVendor(data: VendorOnboardingBody) {
    const existingSlug = await this.vendorRepo.findBySlug(data.slug)
    if (existingSlug)
      throw AppError.Conflict(
        VendorOnboardingOutcomes.SLUG_CONFLICT.code,
        VendorOnboardingOutcomes.SLUG_CONFLICT.message,
      )

    const existingEmail = await this.userRepo.findByEmail(data.ownerEmail)
    if (existingEmail)
      throw AppError.Conflict(
        VendorOnboardingOutcomes.EMAIL_CONFLICT.code,
        VendorOnboardingOutcomes.EMAIL_CONFLICT.message,
      )
    const vendorId = new mongoose.Types.ObjectId()
    const ownerId = new mongoose.Types.ObjectId()

    const tempPassword = EmailUtils.generateTempPassword()
    const hashedPassword = await HashUtils.hashPassword(tempPassword)

    const session = await mongoose.startSession()
    try {
      await session.withTransaction(async () => {
        await this.userRepo.create(
          {
            _id: ownerId,
            name: data.ownerName,
            email: data.ownerEmail,
            password: hashedPassword,
            vendorId,
            permissions: ['ORG_ADMIN'],
            mustChangePassword: true,
          },
          session,
        )

        await this.vendorRepo.create(
          {
            _id: vendorId,
            companyName: data.companyName,
            slug: data.slug,
            ownerId,
          },
          session,
        )
      })
    } finally {
      await session.endSession()
    }

    await this.emailService.sendWelcome(data.ownerEmail, data.ownerName, tempPassword)

    const result: {
      vendorId: string
      ownerId: string
      demoTempPassword?: string
    } = {
      vendorId: vendorId.toString(),
      ownerId: ownerId.toString(),
    }
    if (AppConfig.demoMode) result.demoTempPassword = tempPassword
    return result
  }
}
