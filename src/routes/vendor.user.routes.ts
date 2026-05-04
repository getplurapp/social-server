import { Router } from 'express'
import { validate } from '../middleware/validate'
import { VendorUserController } from '../controllers/vendor/vendor.user.controller'
import { controllerWrapper } from '../utils/controllerWrapper'
import { authenticateVendor } from '../middleware/authenticateVendor'
import { authorize } from '../middleware/authorize'
import * as S from '../schemas/vendor/vendor.user.schema'

const router = Router()
const vc = new VendorUserController()

router.post(
  '/',
  authenticateVendor,
  authorize('ORG_ADMIN'),
  validate(S.createVendorUserSchema),
  controllerWrapper(vc.create),
)

router.get(
  '/',
  authenticateVendor,
  authorize('ORG_ADMIN'),
  controllerWrapper(vc.list),
)

router.patch(
  '/:userId',
  authenticateVendor,
  authorize('ORG_ADMIN'),
  validate(S.updateVendorUserSchema),
  controllerWrapper(vc.update),
)

router.post(
  '/:userId/deactivate',
  authenticateVendor,
  authorize('ORG_ADMIN'),
  controllerWrapper(vc.deactivate),
)

router.post(
  '/:userId/reactivate',
  authenticateVendor,
  authorize('ORG_ADMIN'),
  controllerWrapper(vc.reactivate),
)

export default router
