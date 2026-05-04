import { UserSession, IUserSession } from '../models/user.session.model'
import { BaseRepository } from './base.repository'

export class UserSessionRepository extends BaseRepository<IUserSession> {
  constructor() {
    super(UserSession)
  }

  async upsertSession(
    user: string,
    deviceId: string,
    refreshToken: string,
    expiresAt: Date,
  ) {
    return this.findOneAndUpdate(
      { user, deviceId },
      { refreshToken, expiresAt, lastUsedAt: new Date() },
      { upsert: true, new: true },
    )
  }
}
