import { IVendorSession, VendorSession } from '../models/vendor.session.model'
import { BaseRepository } from './base.repository'

export class VendorSessionRepository extends BaseRepository<IVendorSession> {
  constructor() {
    super(VendorSession)
  }

  async upsertSession(
    vendorUserId: string,
    deviceId: string,
    refreshToken: string,
    expiresAt: Date,
  ) {
    return this.model
      .findOneAndUpdate(
        { vendorUserId, deviceId },
        { refreshToken, expiresAt, updatedAt: new Date() },
        { upsert: true, new: true },
      )
      .exec()
  }
}
