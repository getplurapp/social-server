import { TokenUtils } from '../../utils/token'
import { HashUtils } from '../../utils/hash'
import { UserSessionRepository } from '../../repositories/user.session.repository'
import { UserRepository } from '../../repositories/user.repository'
import { AppError } from '../../utils/appError'
import { AuthOutcomes } from '../../constants/auth/auth.outcomes'
import { IUser } from '../../models/user.model'

export class UserTokenService {
  private readonly sessionRepo = new UserSessionRepository()
  private readonly userRepo = new UserRepository()

  async issueSession(user: IUser, deviceId: string) {
    const userId = user._id.toString()
    const payload = { id: userId, username: user.username, deviceId }

    const accessToken = TokenUtils.createAccessToken(payload)
    const refreshToken = TokenUtils.createRefreshToken(payload)

    const expiresAt = new Date()
    expiresAt.setDate(expiresAt.getDate() + 30)

    await this.sessionRepo.upsertSession(
      userId,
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
        AuthOutcomes.NOT_AUTHENTICATED.code,
        AuthOutcomes.NOT_AUTHENTICATED.message,
      )

    const payload = { id: userId, username: user.username, deviceId }
    const accessToken = TokenUtils.createAccessToken(payload)
    const newRefreshToken = TokenUtils.createRefreshToken(payload)

    const session = await this.sessionRepo.findOneAndUpdate(
      {
        user: userId,
        deviceId,
        refreshToken: HashUtils.sha256(oldRefreshToken),
      },
      {
        refreshToken: HashUtils.sha256(newRefreshToken),
        lastUsedAt: new Date(),
      },
      { new: true },
    )

    if (!session) {
      throw AppError.Unauthorized(
        AuthOutcomes.NOT_AUTHENTICATED.code,
        AuthOutcomes.NOT_AUTHENTICATED.message,
      )
    }

    return { accessToken, refreshToken: newRefreshToken }
  }

  async revokeSession(userId: string, deviceId: string) {
    await this.sessionRepo.deleteOne({ user: userId, deviceId })
  }

  async revokeAllUserSessions(userId: string) {
    await this.sessionRepo.deleteMany({ user: userId })
  }
}
