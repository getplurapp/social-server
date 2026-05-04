import { AsyncLocalStorage } from 'node:async_hooks'
import type { Logger } from 'pino'

export type RequestLogContext = {
  requestId: string
  log: Logger
}

export const requestContext = new AsyncLocalStorage<RequestLogContext>()
