import { Router } from 'express'
import { validate } from '../middleware/validate'
import { UserAuthController } from '../controllers/user/user.auth.controller'
import { controllerWrapper } from '../utils/controllerWrapper'
import { requireDeviceId } from '../middleware/device'
import { authenticate } from '../middleware/authenticate'
import { authLimiter, userSmsLimiter } from '../middleware/rateLimiter'
import * as Sch from '../schemas/auth/user.auth.schema'

const router = Router()
const uc = new UserAuthController()

// --- SIGNUP FLOW ---
router.post(
  '/signup',
  authLimiter,
  validate(Sch.userSignUpSchema),
  controllerWrapper(uc.signUp),
)
router.patch(
  '/signup/update-phone',
  userSmsLimiter,
  validate(Sch.userUpdatePendingPhoneSchema),
  controllerWrapper(uc.updatePhone),
)
router.post(
  '/signup/sms-request',
  userSmsLimiter,
  validate(Sch.userRequestSmsSchema),
  controllerWrapper(uc.requestSms),
)
router.post(
  '/signup/sms-verify',
  authLimiter,
  requireDeviceId,
  validate(Sch.userVerifySmsSchema),
  controllerWrapper(uc.verify),
)

// --- AUTH FLOW ---
router.post(
  '/login',
  authLimiter,
  requireDeviceId,
  validate(Sch.userLoginSchema),
  controllerWrapper(uc.login),
)
router.post(
  '/refresh',
  requireDeviceId,
  validate(Sch.userRefreshSchema),
  controllerWrapper(uc.refresh),
)
router.post(
  '/logout',
  authenticate,
  requireDeviceId,
  controllerWrapper(uc.logout),
)
router.get('/me', authenticate, controllerWrapper(uc.getMe))

// --- FORGOT PASSWORD FLOW ---
router.post(
  '/forgot-password/request',
  userSmsLimiter,
  validate(Sch.userForgotPasswordRequestSchema),
  controllerWrapper(uc.forgotPasswordRequest),
)
router.post(
  '/forgot-password/verify',
  authLimiter,
  requireDeviceId,
  validate(Sch.userForgotPasswordVerifySchema),
  controllerWrapper(uc.forgotPasswordVerify),
)
router.post(
  '/forgot-password/finalize',
  authLimiter,
  requireDeviceId,
  validate(Sch.userResetConfirmSchema),
  controllerWrapper(uc.forgotPasswordFinalize),
)

export default router
