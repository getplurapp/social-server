import { randomBytes } from 'node:crypto'
import validator from 'validator'

export class EmailUtils {
  static generateTempPassword(length = 12): string {
    const charset =
      'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789!@#$%^&*'
    const bytes = randomBytes(length)
    let password = ''
    for (let i = 0; i < length; i++) {
      password += charset[bytes[i] % charset.length]
    }
    return password
  }
  static isValidEmail(email: string): boolean {
    return validator.isEmail(email)
  }
}
