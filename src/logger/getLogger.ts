import type { Logger } from 'pino'
import { baseLogger } from './logger'
import { requestContext } from './context'

export function getLogger(): Logger {
  return requestContext.getStore()?.log ?? baseLogger
}

export function getRequestId(): string | undefined {
  return requestContext.getStore()?.requestId
}
