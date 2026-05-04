import type { Request, Response, NextFunction } from 'express'
import jwt from 'jsonwebtoken'
import { AppError, HttpStatusCode } from '../utils/appError'
import { AuthOutcomes } from '../constants/auth/auth.outcomes'
import { createMiddlewareLog } from '../logger/scoped'
import { requestMeta } from '../utils/requestMeta'

const log = createMiddlewareLog('errorHandler')

/**
 * Always send details to the client (e.g. conflict fields).
 * Internal / debug info should never be placed in `details`;
 * use the structured logger for that instead.
 */
function shouldIncludeDetails(err: AppError): boolean {
  // Hide details only for 5xx errors in production
  if (process.env.NODE_ENV === 'production' && err.statusCode >= HttpStatusCode.INTERNAL_SERVER_ERROR)
    return false
  return !!err.details
}

function isDuplicateKeyError(err: unknown): { field: string } | null {
  if (
    err &&
    typeof err === 'object' &&
    'code' in err &&
    (err as { code: unknown }).code === 11000
  ) {
    const mongoErr = err as { keyPattern?: Record<string, unknown> }
    const field = mongoErr.keyPattern
      ? Object.keys(mongoErr.keyPattern)[0]
      : 'field'
    return { field }
  }
  return null
}

function errorFingerprint(err: unknown): { name?: string; message?: string } {
  if (err && typeof err === 'object') {
    const e = err as { name?: unknown; message?: unknown }
    return {
      name: typeof e.name === 'string' ? e.name : undefined,
      message: typeof e.message === 'string' ? e.message : undefined,
    }
  }
  return {}
}

export function errorHandler(
  err: unknown,
  req: Request,
  res: Response,
  next: NextFunction
) {
  if (res.headersSent) return next(err)

  const logger = log().child(requestMeta(req))

  /* =========================
     AppError (expected errors)
     ========================= */
  if (err instanceof AppError) {
    const isServerError = err.statusCode >= HttpStatusCode.INTERNAL_SERVER_ERROR
    const level: 'warn' | 'error' = isServerError ? 'error' : 'warn'
    const includeDetails = shouldIncludeDetails(err)

    logger[level](
      {
        statusCode: err.statusCode,
        code: err.code,
        isOperational: err.isOperational,
        ...(includeDetails ? { details: err.details } : {}),
      },
      'app_error'
    )

    const payload = {
      code: err.code,
      message: err.message,
      ...(includeDetails ? { details: err.details } : {}),
    }

    switch (err.statusCode) {
      case HttpStatusCode.BAD_REQUEST:
        return res.badRequest(payload)
      case HttpStatusCode.UNAUTHORIZED:
        return res.unauthorized(payload)
      case HttpStatusCode.FORBIDDEN:
        return res.forbidden(payload)
      case HttpStatusCode.NOT_FOUND:
        return res.notFound(payload)
      case HttpStatusCode.CONFLICT:
        return res.conflict(payload)
      case HttpStatusCode.UNPROCESSABLE_ENTITY:
        return res.unprocessable(payload)
      case HttpStatusCode.TOO_MANY_REQUESTS:
        return res.tooManyRequests(payload)
      case HttpStatusCode.INTERNAL_SERVER_ERROR:
      default:
        return res.serverError(payload)
    }
  }

  /* =========================
     MongoDB duplicate key (E11000)
     ========================= */
  const dupKey = isDuplicateKeyError(err)
  if (dupKey) {
    logger.warn({ field: dupKey.field }, 'duplicate_key')
    return res.conflict({
      code: 'DUPLICATE_KEY',
      message: `${dupKey.field} already exists`,
    })
  }

  /* =========================
     JWT errors
     ========================= */
  if (err instanceof jwt.TokenExpiredError) {
    logger.warn({ reason: err.message }, 'jwt_expired')
    return res.unauthorized({
      code: AuthOutcomes.TOKEN_EXPIRED.code,
      message: AuthOutcomes.TOKEN_EXPIRED.message,
      details: { reason: err.message },
    })
  }

  if (err instanceof jwt.JsonWebTokenError) {
    logger.warn({ reason: err.message }, 'jwt_invalid')
    return res.unauthorized({
      code: AuthOutcomes.TOKEN_INVALID.code,
      message: AuthOutcomes.TOKEN_INVALID.message,
      details: { reason: err.message },
    })
  }

  /* =========================
     Unknown / unexpected
     ========================= */
  logger.error({ ...errorFingerprint(err), err }, 'unexpected_error')

  return res.serverError({
    code: 'INTERNAL_ERROR',
    message: 'Internal server error',
  })
}
