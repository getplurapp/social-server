import { Router } from 'express'
import userAuthRoutes from './user.auth.routes'
import vendorAuthRoutes from './vendor.auth.routes'
import vendorUserRoutes from './vendor.user.routes'
import vendorOnboardingRoutes from './vendor.onboarding.routes'

const router = Router()

router.use('/auth/user', userAuthRoutes)
router.use('/auth/vendor', vendorAuthRoutes)
router.use('/vendor/users', vendorUserRoutes)
router.use('/vendor/onboarding', vendorOnboardingRoutes)

export default router
