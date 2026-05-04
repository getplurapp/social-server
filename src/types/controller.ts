import { Request, Response, NextFunction } from 'express'
import { AuthedUser, AuthedVendor } from './express'

export type ControllerContext<
  Body = unknown,
  Params = Record<string, string>,
  Query = Record<string, string | string[]>,
> = {
  req: Request<Params, unknown, Body, Query> & {
    user?: AuthedUser | AuthedVendor
  }
  res: Response
  next: NextFunction
}
