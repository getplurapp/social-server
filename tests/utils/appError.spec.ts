import { AppError, HttpStatusCode } from '../../src/utils/appError'

describe('AppError', () => {
  describe('constructor', () => {
    it('should create an error with all fields', () => {
      const err = new AppError({
        statusCode: HttpStatusCode.BAD_REQUEST,
        code: 'TEST_ERROR',
        message: 'Something went wrong',
        details: { field: 'email' },
      })

      expect(err).toBeInstanceOf(Error)
      expect(err).toBeInstanceOf(AppError)
      expect(err.statusCode).toBe(400)
      expect(err.code).toBe('TEST_ERROR')
      expect(err.message).toBe('Something went wrong')
      expect(err.details).toEqual({ field: 'email' })
      expect(err.isOperational).toBe(true)
    })

    it('should default to 500 and operational=true', () => {
      const err = new AppError({ code: 'UNKNOWN' })
      expect(err.statusCode).toBe(500)
      expect(err.isOperational).toBe(true)
    })
  })

  describe('static factories', () => {
    it('BadRequest creates 400', () => {
      const err = AppError.BadRequest('BAD', 'bad input')
      expect(err.statusCode).toBe(HttpStatusCode.BAD_REQUEST)
      expect(err.code).toBe('BAD')
    })

    it('Unauthorized creates 401', () => {
      const err = AppError.Unauthorized('NO_AUTH', 'not authed')
      expect(err.statusCode).toBe(HttpStatusCode.UNAUTHORIZED)
    })

    it('Forbidden creates 403', () => {
      const err = AppError.Forbidden('FORBIDDEN', 'nope')
      expect(err.statusCode).toBe(HttpStatusCode.FORBIDDEN)
    })

    it('NotFound creates 404', () => {
      const err = AppError.NotFound('MISSING', 'gone')
      expect(err.statusCode).toBe(HttpStatusCode.NOT_FOUND)
    })

    it('Conflict creates 409', () => {
      const err = AppError.Conflict('DUP', 'exists', { fields: ['email'] })
      expect(err.statusCode).toBe(HttpStatusCode.CONFLICT)
      expect(err.details).toEqual({ fields: ['email'] })
    })

    it('TooManyRequests creates 429', () => {
      const err = AppError.TooManyRequests('RATE', 'slow down')
      expect(err.statusCode).toBe(HttpStatusCode.TOO_MANY_REQUESTS)
    })

    it('Internal creates 500 with isOperational=false', () => {
      const err = AppError.Internal('crash')
      expect(err.statusCode).toBe(HttpStatusCode.INTERNAL_SERVER_ERROR)
      expect(err.isOperational).toBe(false)
    })
  })

  describe('data getter (back-compat)', () => {
    it('should return details via data getter', () => {
      const err = AppError.BadRequest('X', 'msg', { foo: 'bar' })
      expect(err.data).toEqual({ foo: 'bar' })
    })
  })
})
