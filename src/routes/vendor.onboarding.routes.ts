import { Router } from 'express'
import { validate } from '../middleware/validate'
import { VendorOnboardingController } from '../controllers/vendor/vendor.onboarding.controller'
import { controllerWrapper } from '../utils/controllerWrapper'
import { vendorOnboardingSchema } from '../schemas/vendor/vendor.onboarding.schema'

const router = Router()
const vc = new VendorOnboardingController()

router.post(
  '/register',
  validate(vendorOnboardingSchema),
  controllerWrapper(vc.register),
)

export default router
