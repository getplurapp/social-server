import { Request, Response, NextFunction } from 'express'
import { AppError } from '../utils/appError'
import { TokenUtils } from '../utils/token'
import { AuthOutcomes } from '../constants/auth/auth.outcomes'
import { createMiddlewareLog } from '../logger/scoped'

const log = createMiddlewareLog('authenticate')

export const authenticate = (
  req: Request,
  _res: Response,
  next: NextFunction,
) => {
  const logger = log()

  try {
    const authHeader = req.headers.authorization

    if (!authHeader?.startsWith('Bearer ')) {
      logger.warn(
        {
          code: AuthOutcomes.AUTH_HEADER_MISSING.code,
          reason: 'auth_header_missing_or_malformed',
          expectedFormat: 'Bearer <access_token>',
          path: req.path,
          method: req.method,
        },
        'unauthorized',
      )

      throw AppError.Unauthorized(
        AuthOutcomes.AUTH_HEADER_MISSING.code,
        AuthOutcomes.AUTH_HEADER_MISSING.message,
        { expectedFormat: 'Bearer <access_token>' },
      )
    }

    const token = authHeader.slice('Bearer '.length).trim()
    if (!token) {
      logger.warn(
        {
          code: AuthOutcomes.ACCESS_TOKEN_MISSING.code,
          reason: 'access_token_missing_after_bearer',
          path: req.path,
          method: req.method,
        },
        'unauthorized',
      )

      throw AppError.Unauthorized(
        AuthOutcomes.ACCESS_TOKEN_MISSING.code,
        AuthOutcomes.ACCESS_TOKEN_MISSING.message,
      )
    }

    const decoded = TokenUtils.verifyAccessToken(token)

    if (!decoded || typeof decoded === 'string') {
      logger.warn(
        {
          code: AuthOutcomes.TOKEN_INVALID.code,
          reason: 'token_invalid_or_non_object_payload',
          path: req.path,
          method: req.method,
        },
        'unauthorized',
      )

      throw AppError.Unauthorized(
        AuthOutcomes.TOKEN_INVALID.code,
        AuthOutcomes.TOKEN_INVALID.message,
        { reason: 'Invalid token or payload' },
      )
    }

    const payload = decoded as { id?: unknown; username?: unknown }
    const id = payload.id
    const username = payload.username

    if (!id || !username) {
      const missing = (['id', 'username'] as const).filter((k) => !payload[k])

      logger.warn(
        {
          code: AuthOutcomes.ACCESS_TOKEN_INVALID_PAYLOAD.code,
          reason: 'missing_required_payload_fields',
          missing,
          path: req.path,
          method: req.method,
        },
        'unauthorized',
      )

      throw AppError.Unauthorized(
        AuthOutcomes.ACCESS_TOKEN_INVALID_PAYLOAD.code,
        AuthOutcomes.ACCESS_TOKEN_INVALID_PAYLOAD.message,
        { missing },
      )
    }

    req.user = {
      id: String(id),
      username: String(username),
    }

    logger.debug(
      { userId: req.user.id, username: req.user.username },
      'authenticated',
    )

    return next()
  } catch (err: unknown) {
    // Let errorHandler log the error (single source of truth)
    return next(err)
  }
}
