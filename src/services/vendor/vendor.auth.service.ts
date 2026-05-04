import { VendorUserRepository } from '../../repositories/vendor.user.repository'
import { VendorRepository } from '../../repositories/vendor.repository'
import { VendorTokenService } from './vendor.token.service'
import { EmailService } from '../email.service'
import { EmailUtils } from '../../utils/email'
import { HashUtils } from '../../utils/hash'
import { AppError } from '../../utils/appError'
import { AppConfig } from '../../config/app.config'
import { VendorAuthOutcomes } from '../../constants/auth/vendor.auth.outcomes'

export class VendorAuthService {
  private readonly userRepo = new VendorUserRepository()
  private readonly vendorRepo = new VendorRepository()
  private readonly tokenService = new VendorTokenService()
  private readonly emailService = new EmailService()

  private static readonly LOCKOUT_THRESHOLDS = [
    { attempts: 5, lockoutMs: 1 * 60 * 1000 },
    { attempts: 8, lockoutMs: 5 * 60 * 1000 },
    { attempts: 11, lockoutMs: 15 * 60 * 1000 },
    { attempts: 14, lockoutMs: 60 * 60 * 1000 },
  ]

  private getLockoutDuration(attempts: number): number | null {
    for (let i = VendorAuthService.LOCKOUT_THRESHOLDS.length - 1; i >= 0; i--) {
      if (attempts >= VendorAuthService.LOCKOUT_THRESHOLDS[i].attempts)
        return VendorAuthService.LOCKOUT_THRESHOLDS[i].lockoutMs
    }
    return null
  }

  async login(email: string, pass: string, deviceId: string) {
    const user = await this.userRepo.findByEmail(email)

    if (user?.lockedUntil && user.lockedUntil > new Date())
      throw AppError.TooManyRequests(
        VendorAuthOutcomes.ACCOUNT_LOCKED.code,
        VendorAuthOutcomes.ACCOUNT_LOCKED.message,
      )

    const valid = user ? await HashUtils.compare(pass, user.password) : false
    if (!user || !valid) {
      if (user) {
        const attempts = user.failedLoginAttempts + 1
        const lockoutMs = this.getLockoutDuration(attempts)
        await this.userRepo.updateById(user._id.toString(), {
          failedLoginAttempts: attempts,
          lockedUntil: lockoutMs ? new Date(Date.now() + lockoutMs) : null,
        })
      }
      throw AppError.Unauthorized(
        VendorAuthOutcomes.CREDENTIALS_INVALID.code,
        VendorAuthOutcomes.CREDENTIALS_INVALID.message,
      )
    }

    if (!user.isActive) {
      throw AppError.Forbidden(
        VendorAuthOutcomes.ACCOUNT_DEACTIVATED.code,
        VendorAuthOutcomes.ACCOUNT_DEACTIVATED.message,
      )
    }

    const vendor = await this.vendorRepo.findById(user.vendorId.toString())
    if (!vendor || vendor.status === 'suspended') {
      throw AppError.Forbidden(
        VendorAuthOutcomes.ORG_SUSPENDED.code,
        VendorAuthOutcomes.ORG_SUSPENDED.message,
      )
    }

    if (user.failedLoginAttempts > 0) {
      await this.userRepo.updateById(user._id.toString(), {
        failedLoginAttempts: 0,
        lockedUntil: null,
      })
    }

    if (user.mustChangePassword) {
      return { mustChangePassword: true, userId: user._id.toString() }
    }

    const tokens = await this.tokenService.issueSession(user, deviceId)
    return { user, tokens, mustChangePassword: false }
  }

  async finalizeFirstLogin(userId: string, newPass: string, deviceId: string) {
    const hashed = await HashUtils.hashPassword(newPass)
    const user = await this.userRepo.updateById(userId, {
      password: hashed,
      mustChangePassword: false,
    })

    if (!user) {
      throw AppError.NotFound(
        VendorAuthOutcomes.USER_NOT_FOUND.code,
        VendorAuthOutcomes.USER_NOT_FOUND.message,
      )
    }

    const tokens = await this.tokenService.issueSession(user, deviceId)
    return { user, tokens }
  }

  /**
   * Manual Password Reset / Onboarding Trigger
   * Generates a temp password and notifies the user via Postmark.
   */
  async triggerManualReset(email: string): Promise<{ demoTempPassword?: string }> {
    const user = await this.userRepo.findByEmail(email)
    if (!user)
      throw AppError.NotFound(
        VendorAuthOutcomes.USER_NOT_FOUND.code,
        VendorAuthOutcomes.USER_NOT_FOUND.message,
      )

    const tempPass = EmailUtils.generateTempPassword()
    const hashed = await HashUtils.hashPassword(tempPass)

    await this.userRepo.updateById(user._id.toString(), {
      password: hashed,
      mustChangePassword: true,
    })

    await this.emailService.sendPasswordReset(user.email, tempPass)

    return AppConfig.demoMode ? { demoTempPassword: tempPass } : {}
  }

  async getVendorUserProfile(userId: string) {
    const user = await this.userRepo.findWithVendor(userId)
    if (!user) {
      throw AppError.NotFound(
        VendorAuthOutcomes.USER_NOT_FOUND.code,
        VendorAuthOutcomes.USER_NOT_FOUND.message,
      )
    }
    return user
  }

  async logout(userId: string, deviceId: string) {
    await this.tokenService.revokeSession(userId, deviceId)
  }

  async refresh(userId: string, refreshToken: string, deviceId: string) {
    return this.tokenService.rotateSession(userId, refreshToken, deviceId)
  }
}
