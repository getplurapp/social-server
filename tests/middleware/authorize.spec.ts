import { authorize } from '../../src/middleware/authorize'
import { createMockRequest, createMockResponse, createMockNext } from '../__mocks__/express.mock'

describe('authorize middleware', () => {
  it('should call next() when user has required permission', () => {
    const req = createMockRequest({
      user: { id: '1', vendorId: 'v1', permissions: ['ORG_ADMIN', 'EVENT_MANAGER'] },
    } as any)
    const res = createMockResponse()
    const next = createMockNext()

    authorize('ORG_ADMIN')(req, res, next)

    expect(next).toHaveBeenCalledWith()
  })

  it('should throw Forbidden when user lacks permission', () => {
    const req = createMockRequest({
      user: { id: '1', vendorId: 'v1', permissions: ['SCAN_TICKETS'] },
    } as any)
    const res = createMockResponse()
    const next = createMockNext()

    expect(() => authorize('ORG_ADMIN')(req, res, next)).toThrow(
      expect.objectContaining({ code: 'VENDOR:NOT_AUTHORIZED' }),
    )
  })

  it('should throw Forbidden when user has no permissions array', () => {
    const req = createMockRequest({
      user: { id: '1', vendorId: 'v1' },
    } as any)
    const res = createMockResponse()
    const next = createMockNext()

    expect(() => authorize('ORG_ADMIN')(req, res, next)).toThrow(
      expect.objectContaining({ code: 'VENDOR:NOT_AUTHORIZED' }),
    )
  })
})
