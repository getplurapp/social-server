import pinoHttp, { type Options } from 'pino-http'
import crypto from 'node:crypto'
import type { RequestHandler, Request, Response, NextFunction } from 'express'
import type { IncomingMessage, ServerResponse } from 'node:http'
import { baseLogger } from './logger'
import { requestContext } from './context'

type ReqWithId = IncomingMessage & { id?: string }
type ResLike = ServerResponse

function headerString(
  value: string | string[] | undefined
): string | undefined {
  return typeof value === 'string' ? value : undefined
}

function getRequestId(req: IncomingMessage): string {
  return (
    headerString(req.headers['x-request-id']) ??
    headerString(req.headers['x-correlation-id']) ??
    crypto.randomUUID()
  )
}

export function createHttpLogger(): RequestHandler {
  const opts: Options = {
    logger: baseLogger,
    genReqId: (req) => getRequestId(req),

    customLogLevel: (_req, res, err) => {
      if (err || res.statusCode >= 500) return 'error'
      if (res.statusCode >= 400) return 'warn'
      return 'info'
    },

    serializers: {
      req(req: ReqWithId) {
        return {
          id: req.id,
          method: (req as { method?: string }).method,
          url: (req as { url?: string }).url,
          headers: req.headers,
        }
      },
      res(res: ResLike) {
        return { statusCode: res.statusCode }
      },
    },
  }

  const httpLogger = pinoHttp(opts)

  const handler: RequestHandler = (
    req: Request,
    res: Response,
    next: NextFunction
  ) => {
    httpLogger(req, res)

    const requestId = req.id
    const log = req.log.child({ requestId })

    requestContext.run({ requestId, log }, () => next())
  }

  return handler
}
