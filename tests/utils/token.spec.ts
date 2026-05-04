import jwt from 'jsonwebtoken'

// Set env vars before importing TokenUtils
process.env.ACCESS_TOKEN_SECRET = 'test-access-secret'
process.env.REFRESH_TOKEN_SECRET = 'test-refresh-secret'
process.env.PASSWORD_RESET_TOKEN_SECRET = 'test-reset-secret'

import { TokenUtils } from '../../src/utils/token'

describe('TokenUtils', () => {
  const payload = { id: 'user123', username: 'testuser', deviceId: 'device-1' }

  describe('createAccessToken / verifyAccessToken', () => {
    it('should create and verify a valid access token', () => {
      const token = TokenUtils.createAccessToken(payload)
      const decoded = TokenUtils.verifyAccessToken(token) as jwt.JwtPayload

      expect(decoded.id).toBe('user123')
      expect(decoded.username).toBe('testuser')
      expect(decoded.exp).toBeDefined()
    })

    it('should throw on tampered token', () => {
      const token = TokenUtils.createAccessToken(payload)
      expect(() => TokenUtils.verifyAccessToken(token + 'x')).toThrow()
    })

    it('should throw on expired token', () => {
      const token = jwt.sign(payload, 'test-access-secret', { expiresIn: '0s' })
      expect(() => TokenUtils.verifyAccessToken(token)).toThrow(jwt.TokenExpiredError)
    })
  })

  describe('createRefreshToken / verifyRefreshToken', () => {
    it('should create and verify a valid refresh token', () => {
      const token = TokenUtils.createRefreshToken(payload)
      const decoded = TokenUtils.verifyRefreshToken(token) as jwt.JwtPayload

      expect(decoded.id).toBe('user123')
      expect(decoded.exp).toBeDefined()
    })

    it('should not verify refresh token with access secret', () => {
      const token = TokenUtils.createRefreshToken(payload)
      expect(() =>
        jwt.verify(token, 'test-access-secret', { algorithms: ['HS256'] }),
      ).toThrow()
    })
  })

  describe('createPasswordResetToken / verifyPasswordResetToken', () => {
    it('should create and verify a reset token with purpose', () => {
      const resetPayload = { id: 'user123', deviceId: 'dev-1', purpose: 'password_reset' }
      const token = TokenUtils.createPasswordResetToken(resetPayload)
      const decoded = TokenUtils.verifyPasswordResetToken(token) as jwt.JwtPayload

      expect(decoded.purpose).toBe('password_reset')
      expect(decoded.id).toBe('user123')
      expect(decoded.deviceId).toBe('dev-1')
    })

    it('should not verify reset token with access secret', () => {
      const token = TokenUtils.createPasswordResetToken(payload)
      expect(() =>
        jwt.verify(token, 'test-access-secret', { algorithms: ['HS256'] }),
      ).toThrow()
    })
  })
})
