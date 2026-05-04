import 'express-serve-static-core'
import type { Logger } from 'pino'

export type AuthedUser = {
  id: string
  username: string
}

export type AuthedVendor = {
  id: string
  vendorId: string
  permissions: string[]
}

declare module 'express-serve-static-core' {
  interface Request {
    id: string
    log: Logger
    user?: AuthedUser | AuthedVendor
    deviceId: string
  }
}
