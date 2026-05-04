import { IVendorUser, VendorUser } from '../models/vendor.user.model'
import { BaseRepository } from './base.repository'

export class VendorUserRepository extends BaseRepository<IVendorUser> {
  constructor() {
    super(VendorUser)
  }

  async findByEmail(email: string) {
    return this.findOne({ email: email.toLowerCase() })
  }

  async findWithVendor(userId: string) {
    return this.model.findById(userId).populate('vendorId').exec()
  }
}
