import jwt, { JwtPayload } from 'jsonwebtoken'

const ACCESS_TOKEN_SECRET = process.env.ACCESS_TOKEN_SECRET!
const REFRESH_TOKEN_SECRET = process.env.REFRESH_TOKEN_SECRET!
const PASSWORD_RESET_TOKEN_SECRET = process.env.PASSWORD_RESET_TOKEN_SECRET!
const ACCESS_TOKEN_EXPIRES_IN = '15m'
const REFRESH_TOKEN_EXPIRES_IN = '7d'
const PASSWORD_RESET_TOKEN_EXPIRES_IN = '5m'
const ALGORITHM = 'HS256'

export class TokenUtils {
  static createAccessToken(payload: JwtPayload) {
    return jwt.sign(payload, ACCESS_TOKEN_SECRET, {
      expiresIn: ACCESS_TOKEN_EXPIRES_IN,
      algorithm: ALGORITHM,
    })
  }

  static createRefreshToken(payload: JwtPayload) {
    return jwt.sign(payload, REFRESH_TOKEN_SECRET, {
      expiresIn: REFRESH_TOKEN_EXPIRES_IN,
      algorithm: ALGORITHM,
    })
  }

  static createPasswordResetToken(payload: JwtPayload) {
    return jwt.sign(payload, PASSWORD_RESET_TOKEN_SECRET, {
      expiresIn: PASSWORD_RESET_TOKEN_EXPIRES_IN,
      algorithm: ALGORITHM,
    })
  }

  static verifyAccessToken(token: string) {
    return jwt.verify(token, ACCESS_TOKEN_SECRET, { algorithms: [ALGORITHM] })
  }

  static verifyRefreshToken(token: string) {
    return jwt.verify(token, REFRESH_TOKEN_SECRET, { algorithms: [ALGORITHM] })
  }

  static verifyPasswordResetToken(token: string): JwtPayload | string {
    return jwt.verify(token, PASSWORD_RESET_TOKEN_SECRET, {
      algorithms: [ALGORITHM],
    })
  }
}
