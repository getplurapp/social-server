import '../../tests/__mocks__/logger.mock'

process.env.ACCESS_TOKEN_SECRET = 'test-access-secret'
process.env.REFRESH_TOKEN_SECRET = 'test-refresh-secret'
process.env.PASSWORD_RESET_TOKEN_SECRET = 'test-reset-secret'

import { authenticateVendor } from '../../src/middleware/authenticateVendor'
import { TokenUtils } from '../../src/utils/token'
import { createMockRequest, createMockResponse, createMockNext } from '../__mocks__/express.mock'

describe('authenticateVendor middleware', () => {
  it('should call next with error when no auth header', () => {
    const req = createMockRequest({ headers: {} })
    const res = createMockResponse()
    const next = createMockNext()

    authenticateVendor(req, res, next)

    expect(next).toHaveBeenCalledWith(
      expect.objectContaining({ code: 'AUTH:HEADER_MISSING' }),
    )
  })

  it('should call next with error when token lacks vendorId', () => {
    const token = TokenUtils.createAccessToken({ id: 'user-1', username: 'test' })
    const req = createMockRequest({ headers: { authorization: `Bearer ${token}` } })
    const res = createMockResponse()
    const next = createMockNext()

    authenticateVendor(req, res, next)

    expect(next).toHaveBeenCalledWith(
      expect.objectContaining({ code: 'VENDOR:NOT_AUTHENTICATED' }),
    )
  })

  it('should set req.user with vendor fields for valid token', () => {
    const token = TokenUtils.createAccessToken({
      id: 'vu-1',
      vendorId: 'v-1',
      permissions: ['ORG_ADMIN'],
    })
    const req = createMockRequest({ headers: { authorization: `Bearer ${token}` } })
    const res = createMockResponse()
    const next = createMockNext()

    authenticateVendor(req, res, next)

    expect(req.user).toEqual({
      id: 'vu-1',
      vendorId: 'v-1',
      permissions: ['ORG_ADMIN'],
    })
    expect(next).toHaveBeenCalledWith()
  })
})
