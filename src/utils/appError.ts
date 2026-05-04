export enum HttpStatusCode {
  OK = 200,
  CREATED = 201,
  BAD_REQUEST = 400,
  UNAUTHORIZED = 401,
  FORBIDDEN = 403,
  NOT_FOUND = 404,
  CONFLICT = 409,
  UNPROCESSABLE_ENTITY = 422,
  TOO_MANY_REQUESTS = 429,
  INTERNAL_SERVER_ERROR = 500,
}

const DefaultErrorMessages: Record<HttpStatusCode, string> = {
  [HttpStatusCode.OK]: 'Success',
  [HttpStatusCode.CREATED]: 'Resource created',
  [HttpStatusCode.BAD_REQUEST]: 'Bad request',
  [HttpStatusCode.UNAUTHORIZED]: 'Unauthorized',
  [HttpStatusCode.FORBIDDEN]: 'Forbidden',
  [HttpStatusCode.NOT_FOUND]: 'Resource not found',
  [HttpStatusCode.CONFLICT]: 'Resource conflict',
  [HttpStatusCode.UNPROCESSABLE_ENTITY]: 'Unprocessable entity',
  [HttpStatusCode.TOO_MANY_REQUESTS]: 'Too many requests',
  [HttpStatusCode.INTERNAL_SERVER_ERROR]: 'Internal server error',
}

export class AppError extends Error {
  statusCode: HttpStatusCode
  code: string
  details?: unknown

  // Back-compat alias (in case any old code uses err.data)
  get data() {
    return this.details
  }

  isOperational: boolean

  constructor(args: {
    statusCode?: HttpStatusCode
    code: string
    message?: string
    details?: unknown
    isOperational?: boolean
  }) {
    const status = args.statusCode ?? HttpStatusCode.INTERNAL_SERVER_ERROR
    super(args.message || DefaultErrorMessages[status])
    this.statusCode = status
    this.code = args.code
    this.details = args.details
    this.isOperational = args.isOperational ?? true
    Error.captureStackTrace(this, this.constructor)
  }

  static BadRequest(code: string, message?: string, details?: unknown) {
    return new AppError({
      statusCode: HttpStatusCode.BAD_REQUEST,
      code,
      message,
      details,
    })
  }

  static Unauthorized(code: string, message?: string, details?: unknown) {
    return new AppError({
      statusCode: HttpStatusCode.UNAUTHORIZED,
      code,
      message,
      details,
    })
  }

  static Forbidden(code: string, message?: string, details?: unknown) {
    return new AppError({
      statusCode: HttpStatusCode.FORBIDDEN,
      code,
      message,
      details,
    })
  }

  static NotFound(code: string, message?: string, details?: unknown) {
    return new AppError({
      statusCode: HttpStatusCode.NOT_FOUND,
      code,
      message,
      details,
    })
  }

  static Conflict(code: string, message?: string, details?: unknown) {
    return new AppError({
      statusCode: HttpStatusCode.CONFLICT,
      code,
      message,
      details,
    })
  }

  static Unprocessable(code: string, message?: string, details?: unknown) {
    return new AppError({
      statusCode: HttpStatusCode.UNPROCESSABLE_ENTITY,
      code,
      message,
      details,
    })
  }

  static TooManyRequests(code: string, message?: string, details?: unknown) {
    return new AppError({
      statusCode: HttpStatusCode.TOO_MANY_REQUESTS,
      code,
      message,
      details,
    })
  }

  static Internal(message?: string, details?: unknown) {
    return new AppError({
      statusCode: HttpStatusCode.INTERNAL_SERVER_ERROR,
      code: 'INTERNAL_ERROR',
      message,
      details,
      isOperational: false,
    })
  }

  static InternalWithCode(code: string, message?: string, details?: unknown) {
    return new AppError({
      statusCode: HttpStatusCode.INTERNAL_SERVER_ERROR,
      code,
      message,
      details,
      isOperational: false,
    })
  }
}
