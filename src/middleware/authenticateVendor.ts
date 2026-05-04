import { Request, Response, NextFunction } from 'express'
import { AppError } from '../utils/appError'
import { TokenUtils } from '../utils/token'
import { AuthOutcomes } from '../constants/auth/auth.outcomes'
import { VendorAuthOutcomes } from '../constants/auth/vendor.auth.outcomes'
import { AuthedVendor } from '../types/express'

export const authenticateVendor = (
  req: Request,
  _res: Response,
  next: NextFunction,
) => {
  try {
    const authHeader = req.headers.authorization
    if (!authHeader?.startsWith('Bearer '))
      throw AppError.Unauthorized(
        AuthOutcomes.AUTH_HEADER_MISSING.code,
        AuthOutcomes.AUTH_HEADER_MISSING.message,
      )

    const token = authHeader.split(' ')[1]
    const decoded = TokenUtils.verifyAccessToken(token) as Partial<AuthedVendor>

    if (!decoded?.id || !decoded?.vendorId) {
      throw AppError.Unauthorized(
        VendorAuthOutcomes.NOT_AUTHENTICATED.code,
        VendorAuthOutcomes.NOT_AUTHENTICATED.message,
      )
    }

    req.user = {
      id: decoded.id,
      vendorId: decoded.vendorId,
      permissions: decoded.permissions || [],
    }
    next()
  } catch (err) {
    next(err)
  }
}
