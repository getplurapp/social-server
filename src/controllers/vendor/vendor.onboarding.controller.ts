import { ControllerContext } from '../../types/controller'
import { VendorOnboardingService } from '../../services/vendor/vendor.onboarding.service'
import { VendorOnboardingOutcomes } from '../../constants/vendor/vendor.onboarding.outcomes'
import { VendorOnboardingBody } from '../../schemas/vendor/vendor.onboarding.schema'

export class VendorOnboardingController {
  private readonly service = new VendorOnboardingService()

  register = async (ctx: ControllerContext<VendorOnboardingBody>) => {
    const result = await this.service.registerVendor(ctx.req.body)
    return ctx.res.created({
      ...VendorOnboardingOutcomes.VENDOR_ONBOARDED,
      data: result,
    })
  }
}
