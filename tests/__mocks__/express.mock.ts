import type { Request, Response, NextFunction } from 'express'

export function createMockRequest(overrides: Partial<Request> = {}): Request {
  return {
    headers: {},
    body: {},
    params: {},
    query: {},
    path: '/test',
    method: 'GET',
    id: 'req-123',
    deviceId: 'device-uuid-1234-5678-abcd-ef0123456789',
    user: undefined,
    ...overrides,
  } as unknown as Request
}

export function createMockResponse(): Response {
  const res = {} as Response
  res.status = jest.fn().mockReturnValue(res)
  res.json = jest.fn().mockReturnValue(res)
  res.ok = jest.fn().mockReturnValue(res)
  res.created = jest.fn().mockReturnValue(res)
  res.badRequest = jest.fn().mockReturnValue(res)
  res.unauthorized = jest.fn().mockReturnValue(res)
  res.forbidden = jest.fn().mockReturnValue(res)
  res.notFound = jest.fn().mockReturnValue(res)
  res.conflict = jest.fn().mockReturnValue(res)
  res.unprocessable = jest.fn().mockReturnValue(res)
  res.tooManyRequests = jest.fn().mockReturnValue(res)
  res.serverError = jest.fn().mockReturnValue(res)
  return res
}

export function createMockNext(): NextFunction {
  return jest.fn()
}
