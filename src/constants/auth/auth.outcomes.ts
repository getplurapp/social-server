export const AuthOutcomes = {
  // Success
  USER_SIGNUP_SUCCESS: {
    code: 'AUTH:USER_SIGNUP_SUCCESS',
    message: 'Details saved. Please verify your phone number.',
  },
  USER_PHONE_UPDATED: {
    code: 'AUTH:USER_PHONE_UPDATED',
    message: 'Phone number updated successfully.',
  },
  USER_SMS_CODE_SENT: {
    code: 'AUTH:USER_SMS_CODE_SENT',
    message: 'A verification code has been sent.',
  },
  USER_SMS_VERIFIED: {
    code: 'AUTH:USER_SMS_VERIFIED',
    message: 'Phone verified successfully. Welcome!',
  },
  USER_LOGIN_SUCCESS: {
    code: 'AUTH:USER_LOGIN_SUCCESS',
    message: 'Login successful.',
  },
  USER_LOGOUT_SUCCESS: {
    code: 'AUTH:USER_LOGOUT_SUCCESS',
    message: 'Logged out successfully.',
  },
  USER_TOKENS_REFRESHED: {
    code: 'AUTH:USER_TOKENS_REFRESHED',
    message: 'Session refreshed.',
  },
  USER_ME_FETCH_SUCCESS: {
    code: 'AUTH:USER_ME_FETCH_SUCCESS',
    message: 'Profile retrieved.',
  },
  USER_PASSWORD_RESET_SUCCESS: {
    code: 'AUTH:USER_PASSWORD_RESET_SUCCESS',
    message: 'Password changed successfully.',
  },
  USER_PASSWORD_RESET_TOKEN_ISSUED: {
    code: 'AUTH:USER_PASSWORD_RESET_TOKEN_ISSUED',
    message: 'Identity verified. You may now reset your password.',
  },
  USER_PASSWORD_RESET_SMS_SENT: {
    code: 'AUTH:USER_PASSWORD_RESET_SMS_SENT',
    message: 'If an account exists, a reset code has been sent.',
  },
  SMS_SEND_SUCCESS: {
    code: 'AUTH:SMS_SEND_SUCCESS',
    message: 'Verification code sent successfully.',
  },

  // Errors
  USER_CONFLICT: {
    code: 'AUTH:USER_CONFLICT',
    message: 'Username, email, or phone is already in use.',
  },
  USER_PENDING_CONFLICT: {
    code: 'AUTH:USER_PENDING_CONFLICT',
    message:
      'That username or email is currently being verified by another user.',
  },
  CREDENTIALS_INVALID: {
    code: 'AUTH:CREDENTIALS_INVALID',
    message: 'Invalid credentials. Please try again.',
  },
  ACCOUNT_LOCKED: {
    code: 'AUTH:ACCOUNT_LOCKED',
    message: 'Too many failed attempts. Please try again later.',
  },
  NOT_AUTHENTICATED: {
    code: 'AUTH:NOT_AUTHENTICATED',
    message: 'Session expired. Please log in again.',
  },
  USER_PENDING_NOT_FOUND: {
    code: 'AUTH:USER_PENDING_NOT_FOUND',
    message:
      'No pending registration found for this number. Please sign up first.',
  },
  DEVICE_MISMATCH: {
    code: 'AUTH:DEVICE_MISMATCH',
    message: 'Security alert: Device mismatch detected.',
  },
  RESET_TOKEN_INVALID: {
    code: 'AUTH:RESET_TOKEN_INVALID',
    message: 'The reset session is invalid or has expired.',
  },
  USER_NOT_FOUND: {
    code: 'AUTH:USER_NOT_FOUND',
    message: 'The requested user account does not exist.',
  },

  // SMS Service Errors
  INVALID_PHONE_FORMAT: {
    code: 'AUTH:INVALID_PHONE_FORMAT',
    message: 'Please enter a valid 10-digit US phone number.',
  },
  SIGNUP_SMS_MAX_ATTEMPTS_EXCEEDED: {
    code: 'AUTH:SMS_MAX_ATTEMPTS',
    message: 'Too many attempts. Please try again later.',
  },
  SIGNUP_SMS_INVALID_CODE: {
    code: 'AUTH:SMS_INVALID_CODE',
    message: 'The code you entered is incorrect.',
  },
  SIGNUP_SMS_NO_PENDING_VERIFICATION: {
    code: 'AUTH:SMS_SESSION_EXPIRED',
    message: 'Verification session expired. Please request a new code.',
  },
  SMS_SEND_FAILED: {
    code: 'AUTH:SMS_SEND_FAILED',
    message: 'Failed to send SMS. Please check the number.',
  },

  // Authenticate Middleware
  AUTH_HEADER_MISSING: {
    code: 'AUTH:HEADER_MISSING',
    message: 'Authorization header is missing or malformed.',
  },
  ACCESS_TOKEN_MISSING: {
    code: 'AUTH:TOKEN_MISSING',
    message: 'Access token is missing.',
  },
  TOKEN_EXPIRED: {
    code: 'AUTH:TOKEN_EXPIRED',
    message: 'Session has expired. Please log in again.',
  },
  TOKEN_INVALID: {
    code: 'AUTH:TOKEN_INVALID',
    message: 'Session is invalid or has expired.',
  },
  ACCESS_TOKEN_INVALID_PAYLOAD: {
    code: 'AUTH:INVALID_PAYLOAD',
    message: 'The session payload is corrupt or incomplete.',
  },
}
