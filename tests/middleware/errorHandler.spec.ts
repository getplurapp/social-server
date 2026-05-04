import '../../tests/__mocks__/logger.mock'

process.env.ACCESS_TOKEN_SECRET = 'test-access-secret'
process.env.REFRESH_TOKEN_SECRET = 'test-refresh-secret'
process.env.PASSWORD_RESET_TOKEN_SECRET = 'test-reset-secret'

import jwt from 'jsonwebtoken'
import { errorHandler } from '../../src/middleware/errorHandler'
import { AppError, HttpStatusCode } from '../../src/utils/appError'
import { createMockRequest, createMockResponse, createMockNext } from '../__mocks__/express.mock'

describe('errorHandler middleware', () => {
  it('should handle AppError BadRequest', () => {
    const err = AppError.BadRequest('INVALID', 'bad input')
    const req = createMockRequest()
    const res = createMockResponse()
    const next = createMockNext()

    errorHandler(err, req, res, next)

    expect(res.badRequest).toHaveBeenCalledWith(
      expect.objectContaining({ code: 'INVALID', message: 'bad input' }),
    )
  })

  it('should handle AppError Unauthorized', () => {
    const err = AppError.Unauthorized('NO_AUTH', 'not logged in')
    const req = createMockRequest()
    const res = createMockResponse()
    const next = createMockNext()

    errorHandler(err, req, res, next)

    expect(res.unauthorized).toHaveBeenCalled()
  })

  it('should handle AppError Conflict with details', () => {
    const err = AppError.Conflict('DUP', 'exists', { fields: ['email'] })
    const req = createMockRequest()
    const res = createMockResponse()
    const next = createMockNext()

    errorHandler(err, req, res, next)

    expect(res.conflict).toHaveBeenCalledWith(
      expect.objectContaining({ details: { fields: ['email'] } }),
    )
  })

  it('should handle MongoDB duplicate key error (E11000)', () => {
    const err = { code: 11000, keyPattern: { email: 1 } }
    const req = createMockRequest()
    const res = createMockResponse()
    const next = createMockNext()

    errorHandler(err, req, res, next)

    expect(res.conflict).toHaveBeenCalledWith(
      expect.objectContaining({ code: 'DUPLICATE_KEY', message: 'email already exists' }),
    )
  })

  it('should handle jwt.TokenExpiredError', () => {
    const err = new jwt.TokenExpiredError('jwt expired', new Date())
    const req = createMockRequest()
    const res = createMockResponse()
    const next = createMockNext()

    errorHandler(err, req, res, next)

    expect(res.unauthorized).toHaveBeenCalledWith(
      expect.objectContaining({ code: 'AUTH:TOKEN_EXPIRED' }),
    )
  })

  it('should handle jwt.JsonWebTokenError', () => {
    const err = new jwt.JsonWebTokenError('invalid signature')
    const req = createMockRequest()
    const res = createMockResponse()
    const next = createMockNext()

    errorHandler(err, req, res, next)

    expect(res.unauthorized).toHaveBeenCalledWith(
      expect.objectContaining({ code: 'AUTH:TOKEN_INVALID' }),
    )
  })

  it('should handle unknown errors with 500', () => {
    const err = new Error('something unexpected')
    const req = createMockRequest()
    const res = createMockResponse()
    const next = createMockNext()

    errorHandler(err, req, res, next)

    expect(res.serverError).toHaveBeenCalledWith(
      expect.objectContaining({ code: 'INTERNAL_ERROR' }),
    )
  })

  it('should call next(err) when headers already sent', () => {
    const err = AppError.BadRequest('X', 'x')
    const req = createMockRequest()
    const res = createMockResponse()
    Object.defineProperty(res, 'headersSent', { value: true })
    const next = createMockNext()

    errorHandler(err, req, res, next)

    expect(next).toHaveBeenCalledWith(err)
    expect(res.badRequest).not.toHaveBeenCalled()
  })
})
