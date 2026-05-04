import type { Request, Response, NextFunction } from 'express'
import type { ControllerContext } from '../types/controller'
import { getLogger } from '../logger/getLogger'

export const controllerWrapper =
  <
    Body = unknown,
    Params = Record<string, string>,
    Query = Record<string, string | string[]>
  >(
    fn: (ctx: ControllerContext<Body, Params, Query>) => Promise<unknown>
  ) =>
  (
    req: Request<Params, unknown, Body, Query>,
    res: Response,
    next: NextFunction
  ) => {
    const log = getLogger().child({
      layer: 'controller',
      method: req.method,
      path: req.path,
    })

    const start = Date.now()
    log.info('controller.start')

    return Promise.resolve(fn({ req, res, next }))
      .then((result) => {
        log.info(
          { ms: Date.now() - start, statusCode: res.statusCode },
          'controller.ok'
        )
        return result
      })
      .catch((err: unknown) => {
        log.error({ err, ms: Date.now() - start }, 'controller.err')
        next(err)
      })
  }
