import '../../tests/__mocks__/logger.mock'
import { z } from 'zod'
import { validate } from '../../src/middleware/validate'
import { createMockRequest, createMockResponse, createMockNext } from '../__mocks__/express.mock'

const testSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8),
})

describe('validate middleware', () => {
  it('should call next() and assign parsed body for valid input', () => {
    const req = createMockRequest({
      body: { email: 'test@example.com', password: 'longpass123' },
    })
    const res = createMockResponse()
    const next = createMockNext()

    validate(testSchema)(req, res, next)

    expect(next).toHaveBeenCalledWith()
    expect(req.body).toEqual({ email: 'test@example.com', password: 'longpass123' })
  })

  it('should call next with AppError for invalid input', () => {
    const req = createMockRequest({
      body: { email: 'not-email', password: 'short' },
    })
    const res = createMockResponse()
    const next = createMockNext()

    validate(testSchema)(req, res, next)

    expect(next).toHaveBeenCalledWith(
      expect.objectContaining({
        code: 'VALIDATION:REQUEST_FAILED',
        statusCode: 400,
      }),
    )
  })

  it('should include field errors in details', () => {
    const req = createMockRequest({
      body: { email: 'bad', password: 'x' },
    })
    const res = createMockResponse()
    const next = createMockNext()

    validate(testSchema)(req, res, next)

    const error = (next as jest.Mock).mock.calls[0][0]
    expect(error.details).toHaveProperty('email')
    expect(error.details).toHaveProperty('password')
  })

  it('should validate query params when location is query', () => {
    const querySchema = z.object({ page: z.string() })
    const req = createMockRequest({ query: { page: '1' } })
    const res = createMockResponse()
    const next = createMockNext()

    validate(querySchema, 'query')(req, res, next)

    expect(next).toHaveBeenCalledWith()
  })
})
