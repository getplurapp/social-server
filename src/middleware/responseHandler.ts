import type { Request, Response, NextFunction } from 'express'
import { HttpStatusCode } from '../utils/appError'
import { ApiResponse } from '../utils/apiResponse'

type SuccessObject<T> = {
  code: string
  message: string
  data?: T
  meta?: Record<string, unknown>
}

type ErrorObject<D> = {
  code: string
  message: string
  details?: D
  meta?: Record<string, unknown>
}

type SuccessArgs<T> =
  | [message: string, data?: T, meta?: Record<string, unknown>]
  | [args: SuccessObject<T>]

type ErrorArgs<D> =
  | [message: string, details?: D, meta?: Record<string, unknown>]
  | [args: ErrorObject<D>]

// serverError can be called with no args
type ServerErrorArgs<D> = [] | ErrorArgs<D>

function parseSuccessArgs<T>(args: SuccessArgs<T>): SuccessObject<T> {
  const first = args[0]
  if (typeof first === 'string') {
    const message = first
    const data = args.length > 1 ? args[1] : undefined
    const meta = args.length > 2 ? args[2] : undefined
    return { code: 'OK', message, data, meta }
  }
  return first
}

function parseErrorArgs<D>(args: ErrorArgs<D>): ErrorObject<D> {
  const first = args[0]
  if (typeof first === 'string') {
    const message = first
    const details = args.length > 1 ? args[1] : undefined
    const meta = args.length > 2 ? args[2] : undefined
    return { code: 'ERROR', message, details, meta }
  }
  return first
}

declare module 'express-serve-static-core' {
  interface Response {
    ok: <T>(...args: SuccessArgs<T>) => Response
    created: <T>(...args: SuccessArgs<T>) => Response

    badRequest: <D = unknown>(...args: ErrorArgs<D>) => Response
    unauthorized: <D = unknown>(...args: ErrorArgs<D>) => Response
    forbidden: <D = unknown>(...args: ErrorArgs<D>) => Response
    notFound: <D = unknown>(...args: ErrorArgs<D>) => Response
    conflict: <D = unknown>(...args: ErrorArgs<D>) => Response
    unprocessable: <D = unknown>(...args: ErrorArgs<D>) => Response
    tooManyRequests: <D = unknown>(...args: ErrorArgs<D>) => Response
    serverError: <D = unknown>(...args: ServerErrorArgs<D>) => Response
  }
}

export function responseHandler(
  req: Request,
  res: Response,
  next: NextFunction
) {
  // Prefer the request id assigned by your HTTP logger (pino-http genReqId)
  const requestId: string = req.id

  res.ok = function <T>(...args: SuccessArgs<T>) {
    const { code, message, data, meta } = parseSuccessArgs(args)
    return res.status(HttpStatusCode.OK).json(
      ApiResponse.success<T>({
        status: HttpStatusCode.OK,
        requestId,
        code,
        message,
        data,
        meta,
      })
    )
  }

  res.created = function <T>(...args: SuccessArgs<T>) {
    const { code, message, data, meta } = parseSuccessArgs(args)
    return res.status(HttpStatusCode.CREATED).json(
      ApiResponse.success<T>({
        status: HttpStatusCode.CREATED,
        requestId,
        code,
        message,
        data,
        meta,
      })
    )
  }

  res.badRequest = function <D = unknown>(...args: ErrorArgs<D>) {
    const { code, message, details, meta } = parseErrorArgs(args)
    return res.status(HttpStatusCode.BAD_REQUEST).json(
      ApiResponse.error({
        status: HttpStatusCode.BAD_REQUEST,
        requestId,
        code,
        message,
        details,
        meta,
      })
    )
  }

  res.unauthorized = function <D = unknown>(...args: ErrorArgs<D>) {
    const { code, message, details, meta } = parseErrorArgs(args)
    return res.status(HttpStatusCode.UNAUTHORIZED).json(
      ApiResponse.error({
        status: HttpStatusCode.UNAUTHORIZED,
        requestId,
        code,
        message,
        details,
        meta,
      })
    )
  }

  res.forbidden = function <D = unknown>(...args: ErrorArgs<D>) {
    const { code, message, details, meta } = parseErrorArgs(args)
    return res.status(HttpStatusCode.FORBIDDEN).json(
      ApiResponse.error({
        status: HttpStatusCode.FORBIDDEN,
        requestId,
        code,
        message,
        details,
        meta,
      })
    )
  }

  res.notFound = function <D = unknown>(...args: ErrorArgs<D>) {
    const { code, message, details, meta } = parseErrorArgs(args)
    return res.status(HttpStatusCode.NOT_FOUND).json(
      ApiResponse.error({
        status: HttpStatusCode.NOT_FOUND,
        requestId,
        code,
        message,
        details,
        meta,
      })
    )
  }

  res.conflict = function <D = unknown>(...args: ErrorArgs<D>) {
    const { code, message, details, meta } = parseErrorArgs(args)
    return res.status(HttpStatusCode.CONFLICT).json(
      ApiResponse.error({
        status: HttpStatusCode.CONFLICT,
        requestId,
        code,
        message,
        details,
        meta,
      })
    )
  }

  res.unprocessable = function <D = unknown>(...args: ErrorArgs<D>) {
    const { code, message, details, meta } = parseErrorArgs(args)
    return res.status(HttpStatusCode.UNPROCESSABLE_ENTITY).json(
      ApiResponse.error({
        status: HttpStatusCode.UNPROCESSABLE_ENTITY,
        requestId,
        code,
        message,
        details,
        meta,
      })
    )
  }

  res.tooManyRequests = function <D = unknown>(...args: ErrorArgs<D>) {
    const { code, message, details, meta } = parseErrorArgs(args)
    return res.status(HttpStatusCode.TOO_MANY_REQUESTS).json(
      ApiResponse.error({
        status: HttpStatusCode.TOO_MANY_REQUESTS,
        requestId,
        code,
        message,
        details,
        meta,
      })
    )
  }

  res.serverError = function <D = unknown>(...args: ServerErrorArgs<D>) {
    const parsed: ErrorObject<D> =
      args.length > 0
        ? parseErrorArgs(args as ErrorArgs<D>)
        : { code: 'INTERNAL_ERROR', message: 'Internal server error' }

    return res.status(HttpStatusCode.INTERNAL_SERVER_ERROR).json(
      ApiResponse.error({
        status: HttpStatusCode.INTERNAL_SERVER_ERROR,
        requestId,
        code: parsed.code || 'INTERNAL_ERROR',
        message: parsed.message || 'Internal server error',
        details: parsed.details,
        meta: parsed.meta,
      })
    )
  }

  next()
}
