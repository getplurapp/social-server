import type { Request, Response, NextFunction } from 'express'
import { ZodError, type ZodObject } from 'zod'
import { AppError } from '../utils/appError'
import { ValidationOutcomes } from '../constants/validation/validation.outcomes'
import { createMiddlewareLog } from '../logger/scoped'

const log = createMiddlewareLog('validate')

export const validate =
  <T extends ZodObject<any>>(
    schema: T,
    location: 'body' | 'query' | 'params' = 'body'
  ) =>
  (req: Request, _res: Response, next: NextFunction) => {
    const logger = log().child({ location })

    try {
      const parsed = schema.parse(req[location])
      req[location] = parsed
      return next()
    } catch (err: unknown) {
      if (err instanceof ZodError) {
        const fieldErrors: Record<string, string> = {}
        const fields: string[] = []

        for (const issue of err.issues) {
          const path = issue.path.join('.') || 'unknown'
          fieldErrors[path] = issue.message
          fields.push(path)
        }

        // Meaningful + safe: which fields failed, not the values
        logger.warn(
          {
            reason: 'zod_validation_failed',
            path: req.path,
            method: req.method,
            fields,
          },
          'bad_request'
        )

        return next(
          AppError.BadRequest(
            ValidationOutcomes.REQUEST_VALIDATION_FAILED.code,
            ValidationOutcomes.REQUEST_VALIDATION_FAILED.message,
            fieldErrors
          )
        )
      }

      // unexpected: let errorHandler log it once
      return next(
        AppError.Internal(ValidationOutcomes.INTERNAL_VALIDATION_ERROR.message)
      )
    }
  }
