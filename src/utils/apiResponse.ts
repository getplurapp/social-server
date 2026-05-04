import { HttpStatusCode } from './appError'

export type ApiEnvelope<T> = {
  ok: boolean
  status: number
  requestId?: string

  // always present
  code: string
  message: string

  // present on success
  data?: T
  meta?: Record<string, unknown>

  // present on error (details only; no duplication)
  error?: {
    details?: unknown
  }
}

export class ApiResponse {
  static success<T>(args: {
    status: HttpStatusCode
    requestId?: string
    code: string
    message: string
    data?: T
    meta?: Record<string, unknown>
  }): ApiEnvelope<T> {
    const { status, requestId, code, message, data, meta } = args

    const res: ApiEnvelope<T> = {
      ok: true,
      status,
      requestId,
      code,
      message,
    }

    if (data !== undefined) res.data = data
    if (meta !== undefined) res.meta = meta

    return res
  }

  static error(args: {
    status: HttpStatusCode
    requestId?: string
    code: string
    message: string
    details?: unknown
    meta?: Record<string, unknown>
  }): ApiEnvelope<null> {
    const { status, requestId, code, message, details, meta } = args

    const res: ApiEnvelope<null> = {
      ok: false,
      status,
      requestId,
      code,
      message,
    }

    if (details !== undefined) res.error = { details }
    if (meta !== undefined) res.meta = meta

    return res
  }
}
