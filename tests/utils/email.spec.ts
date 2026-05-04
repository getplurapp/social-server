import { EmailUtils } from '../../src/utils/email'

describe('EmailUtils', () => {
  describe('generateTempPassword', () => {
    it('should generate a string of default length 12', () => {
      const pass = EmailUtils.generateTempPassword()
      expect(pass).toHaveLength(12)
    })

    it('should generate a string of custom length', () => {
      const pass = EmailUtils.generateTempPassword(20)
      expect(pass).toHaveLength(20)
    })

    it('should produce different passwords each call', () => {
      const p1 = EmailUtils.generateTempPassword()
      const p2 = EmailUtils.generateTempPassword()
      expect(p1).not.toBe(p2)
    })

    it('should only contain characters from the charset', () => {
      const charset = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789!@#$%^&*'
      const pass = EmailUtils.generateTempPassword(100)
      for (const char of pass) {
        expect(charset).toContain(char)
      }
    })
  })

  describe('isValidEmail', () => {
    it('should return true for valid email', () => {
      expect(EmailUtils.isValidEmail('test@example.com')).toBe(true)
    })

    it('should return false for invalid email', () => {
      expect(EmailUtils.isValidEmail('not-an-email')).toBe(false)
    })
  })
})
