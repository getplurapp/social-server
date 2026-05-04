export const mockLogger = {
  info: jest.fn(),
  warn: jest.fn(),
  error: jest.fn(),
  debug: jest.fn(),
  child: jest.fn().mockReturnThis(),
}

jest.mock('../../src/logger/getLogger', () => ({
  getLogger: () => mockLogger,
}))

jest.mock('../../src/logger/scoped', () => ({
  createServiceLog: () => () => mockLogger,
  createMiddlewareLog: () => () => mockLogger,
}))
