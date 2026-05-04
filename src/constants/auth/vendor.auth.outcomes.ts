export const VendorAuthOutcomes = {
  LOGIN_SUCCESS: { code: 'VENDOR:LOGIN_SUCCESS', message: 'Login successful.' },
  PASSWORD_UPDATE_SUCCESS: {
    code: 'VENDOR:PASSWORD_UPDATE_SUCCESS',
    message: 'Password updated and session started.',
  },
  LOGOUT_SUCCESS: {
    code: 'VENDOR:LOGOUT_SUCCESS',
    message: 'Logged out successfully.',
  },
  TOKENS_REFRESHED: {
    code: 'VENDOR:TOKENS_REFRESHED',
    message: 'Session refreshed.',
  },
  ME_FETCH_SUCCESS: {
    code: 'VENDOR:ME_FETCH_SUCCESS',
    message: 'Vendor profile retrieved.',
  },
  MUST_CHANGE_PASSWORD: {
    code: 'VENDOR:MUST_CHANGE_PASSWORD',
    message: 'Password reset required for first-time login.',
  },
  CREDENTIALS_INVALID: {
    code: 'VENDOR:CREDENTIALS_INVALID',
    message: 'Invalid email or password.',
  },
  ACCOUNT_LOCKED: {
    code: 'VENDOR:ACCOUNT_LOCKED',
    message: 'Too many failed attempts. Please try again later.',
  },
  ACCOUNT_DEACTIVATED: {
    code: 'VENDOR:ACCOUNT_DEACTIVATED',
    message: 'This staff account has been deactivated.',
  },
  ORG_SUSPENDED: {
    code: 'VENDOR:ORG_SUSPENDED',
    message: 'The organization account is suspended. Contact support.',
  },
  NOT_AUTHENTICATED: {
    code: 'VENDOR:NOT_AUTHENTICATED',
    message: 'Session expired. Please log in again.',
  },
  USER_NOT_FOUND: {
    code: 'VENDOR:USER_NOT_FOUND',
    message: 'The requested vendor user account does not exist.',
  },
  NOT_AUTHORIZED: {
    code: 'VENDOR:NOT_AUTHORIZED',
    message: 'You do not have permission to perform this action.',
  },
  RESET_PASSWORD_SENT: {
    code: 'VENDOR:RESET_PASSWORD_SENT',
    message: 'If that email exists, a reset link has been sent.',
  },
  WELCOME_EMAIL_SENT: {
    code: 'VENDOR:WELCOME_EMAIL_SENT',
    message: 'Welcome email sent to new vendor user.',
  },
  USER_CREATED: {
    code: 'VENDOR:USER_CREATED',
    message: 'Vendor user created and welcome email sent.',
  },
  USER_UPDATED: {
    code: 'VENDOR:USER_UPDATED',
    message: 'Vendor user updated.',
  },
  USER_DEACTIVATED: {
    code: 'VENDOR:USER_DEACTIVATED',
    message: 'Vendor user deactivated.',
  },
  USER_REACTIVATED: {
    code: 'VENDOR:USER_REACTIVATED',
    message: 'Vendor user reactivated.',
  },
  TEAM_LIST_SUCCESS: {
    code: 'VENDOR:TEAM_LIST_SUCCESS',
    message: 'Team members retrieved.',
  },
  EMAIL_CONFLICT: {
    code: 'VENDOR:EMAIL_CONFLICT',
    message: 'A user with this email already exists.',
  },
  OWNER_PROTECTED: {
    code: 'VENDOR:OWNER_PROTECTED',
    message: 'The organization owner cannot be modified or deactivated.',
  },
}
