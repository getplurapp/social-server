export function createMockSmsService() {
  return {
    sendVerificationCode: jest.fn(),
    checkVerificationCode: jest.fn(),
  }
}

export function createMockEmailService() {
  return {
    sendPasswordReset: jest.fn(),
    sendWelcome: jest.fn(),
  }
}

export function createMockUserTokenService() {
  return {
    issueSession: jest.fn(),
    rotateSession: jest.fn(),
    revokeSession: jest.fn(),
    revokeAllUserSessions: jest.fn(),
  }
}

export function createMockVendorTokenService() {
  return {
    issueSession: jest.fn(),
    rotateSession: jest.fn(),
    revokeSession: jest.fn(),
  }
}
