import { Vendor, IVendor } from '../models/vendor.model'
import { BaseRepository } from './base.repository'

export class VendorRepository extends BaseRepository<IVendor> {
  constructor() {
    super(Vendor)
  }

  /**
   * Checks if the vendor is eligible to host paid events.
   * This is used as a gatekeeper in the Event Service.
   */
  async isPaymentReady(id: string): Promise<boolean> {
    const vendor = await this.model
      .findById(id)
      .select('stripeAccountId status')
      .exec()
    return !!(vendor?.stripeAccountId && vendor.status === 'active')
  }

  /**
   * Find vendor by its URL-friendly slug
   */
  async findBySlug(slug: string): Promise<IVendor | null> {
    return this.findOne({ slug: slug.toLowerCase() })
  }
}
