import { Router } from 'express'
import { validate } from '../middleware/validate'
import { VendorAuthController } from '../controllers/vendor/vendor.auth.controller'
import { controllerWrapper } from '../utils/controllerWrapper'
import { requireDeviceId } from '../middleware/device'
import { authenticateVendor } from '../middleware/authenticateVendor'
import { authLimiter } from '../middleware/rateLimiter'
import * as S from '../schemas/auth/vendor.auth.schema'

const router = Router()
const vc = new VendorAuthController()

// --- AUTH FLOW ---
router.post(
  '/login',
  authLimiter,
  requireDeviceId,
  validate(S.vendorLoginSchema),
  controllerWrapper(vc.login),
)
router.post(
  '/set-password',
  authLimiter,
  requireDeviceId,
  validate(S.vendorSetPasswordSchema),
  controllerWrapper(vc.setPassword),
)
router.post(
  '/refresh',
  requireDeviceId,
  validate(S.vendorRefreshSchema),
  controllerWrapper(vc.refresh),
)
router.get('/me', authenticateVendor, controllerWrapper(vc.getMe))
router.post(
  '/logout',
  authenticateVendor,
  requireDeviceId,
  controllerWrapper(vc.logout),
)

// --- FORGOT PASSWORD FLOW ---
router.post(
  '/reset-password',
  authLimiter,
  validate(S.vendorResetPasswordSchema),
  controllerWrapper(vc.resetPassword),
)

export default router
