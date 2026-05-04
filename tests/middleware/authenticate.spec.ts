import '../../tests/__mocks__/logger.mock'

process.env.ACCESS_TOKEN_SECRET = 'test-access-secret'
process.env.REFRESH_TOKEN_SECRET = 'test-refresh-secret'
process.env.PASSWORD_RESET_TOKEN_SECRET = 'test-reset-secret'

import { authenticate } from '../../src/middleware/authenticate'
import { TokenUtils } from '../../src/utils/token'
import { createMockRequest, createMockResponse, createMockNext } from '../__mocks__/express.mock'

describe('authenticate middleware', () => {
  it('should call next with error when no auth header', () => {
    const req = createMockRequest({ headers: {} })
    const res = createMockResponse()
    const next = createMockNext()

    authenticate(req, res, next)

    expect(next).toHaveBeenCalledWith(
      expect.objectContaining({ code: 'AUTH:HEADER_MISSING' }),
    )
  })

  it('should call next with error when auth header does not start with Bearer', () => {
    const req = createMockRequest({ headers: { authorization: 'Basic xyz' } })
    const res = createMockResponse()
    const next = createMockNext()

    authenticate(req, res, next)

    expect(next).toHaveBeenCalledWith(
      expect.objectContaining({ code: 'AUTH:HEADER_MISSING' }),
    )
  })

  it('should call next with error when token is empty after Bearer', () => {
    const req = createMockRequest({ headers: { authorization: 'Bearer ' } })
    const res = createMockResponse()
    const next = createMockNext()

    authenticate(req, res, next)

    expect(next).toHaveBeenCalledWith(
      expect.objectContaining({ code: 'AUTH:TOKEN_MISSING' }),
    )
  })

  it('should call next with error for invalid token', () => {
    const req = createMockRequest({ headers: { authorization: 'Bearer invalid.token.here' } })
    const res = createMockResponse()
    const next = createMockNext()

    authenticate(req, res, next)

    expect(next).toHaveBeenCalledWith(expect.any(Error))
  })

  it('should set req.user and call next() for valid token', () => {
    const token = TokenUtils.createAccessToken({ id: 'user-1', username: 'john' })
    const req = createMockRequest({ headers: { authorization: `Bearer ${token}` } })
    const res = createMockResponse()
    const next = createMockNext()

    authenticate(req, res, next)

    expect(req.user).toEqual({ id: 'user-1', username: 'john' })
    expect(next).toHaveBeenCalledWith()
  })

  it('should reject token missing required payload fields', () => {
    const token = TokenUtils.createAccessToken({ id: 'user-1' }) // missing username
    const req = createMockRequest({ headers: { authorization: `Bearer ${token}` } })
    const res = createMockResponse()
    const next = createMockNext()

    authenticate(req, res, next)

    expect(next).toHaveBeenCalledWith(
      expect.objectContaining({ code: 'AUTH:INVALID_PAYLOAD' }),
    )
  })
})
