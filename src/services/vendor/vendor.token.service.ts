import { TokenUtils } from '../../utils/token'
import { HashUtils } from '../../utils/hash'
import { VendorSessionRepository } from '../../repositories/vendor.session.repository'
import { VendorUserRepository } from '../../repositories/vendor.user.repository'
import { AppError } from '../../utils/appError'
import { VendorAuthOutcomes } from '../../constants/auth/vendor.auth.outcomes'
import { IVendorUser } from '../../models/vendor.user.model'

export class VendorTokenService {
  private readonly sessionRepo = new VendorSessionRepository()
  private readonly userRepo = new VendorUserRepository()

  async issueSession(user: IVendorUser, deviceId: string) {
    const payload = {
      id: user._id.toString(),
      vendorId: user.vendorId.toString(),
      permissions: user.permissions,
      deviceId,
    }

    const accessToken = TokenUtils.createAccessToken(payload)
    const refreshToken = TokenUtils.createRefreshToken(payload)

    const expiresAt = new Date()
    expiresAt.setDate(expiresAt.getDate() + 30)

    await this.sessionRepo.upsertSession(
      user._id.toString(),
      deviceId,
      HashUtils.sha256(refreshToken),
      expiresAt,
    )
    return { accessToken, refreshToken }
  }

  async rotateSession(
    userId: string,
    oldRefreshToken: string,
    deviceId: string,
  ) {
    const user = await this.userRepo.findById(userId)
    if (!user)
      throw AppError.Unauthorized(
        VendorAuthOutcomes.NOT_AUTHENTICATED.code,
        VendorAuthOutcomes.NOT_AUTHENTICATED.message,
      )

    const payload = {
      id: user._id.toString(),
      vendorId: user.vendorId.toString(),
      permissions: user.permissions,
      deviceId,
    }

    const accessToken = TokenUtils.createAccessToken(payload)
    const newRefreshToken = TokenUtils.createRefreshToken(payload)

    const session = await this.sessionRepo.findOneAndUpdate(
      {
        vendorUserId: userId,
        deviceId,
        refreshToken: HashUtils.sha256(oldRefreshToken),
      },
      { refreshToken: HashUtils.sha256(newRefreshToken) },
    )

    if (!session)
      throw AppError.Unauthorized(
        VendorAuthOutcomes.NOT_AUTHENTICATED.code,
        VendorAuthOutcomes.NOT_AUTHENTICATED.message,
      )
    return { accessToken, refreshToken: newRefreshToken }
  }

  async revokeSession(userId: string, deviceId: string) {
    await this.sessionRepo.deleteOne({ vendorUserId: userId, deviceId })
  }
}
