import { Request, Response, NextFunction } from 'express'
import { AppError } from '../utils/appError'
import { VendorAuthOutcomes } from '../constants/auth/vendor.auth.outcomes'
import { AuthedVendor } from '../types/express'

export const authorize = (requiredPermission: string) => {
  return (req: Request, _res: Response, next: NextFunction) => {
    const user = req.user as AuthedVendor

    if (!user?.permissions?.includes(requiredPermission)) {
      throw AppError.Forbidden(
        VendorAuthOutcomes.NOT_AUTHORIZED.code,
        VendorAuthOutcomes.NOT_AUTHORIZED.message,
      )
    }

    next()
  }
}
