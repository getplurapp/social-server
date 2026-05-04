import { HashUtils } from '../../src/utils/hash'

describe('HashUtils', () => {
  describe('hashPassword', () => {
    it('should return a salt:hash formatted string', async () => {
      const result = await HashUtils.hashPassword('testPassword123')
      expect(result).toMatch(/^[a-f0-9]+:[a-f0-9]+$/)
    })

    it('should produce different hashes for same password (random salt)', async () => {
      const hash1 = await HashUtils.hashPassword('samePassword')
      const hash2 = await HashUtils.hashPassword('samePassword')
      expect(hash1).not.toBe(hash2)
    })
  })

  describe('compare', () => {
    it('should return true for matching password', async () => {
      const password = 'MySecurePass123!'
      const hashed = await HashUtils.hashPassword(password)
      const result = await HashUtils.compare(password, hashed)
      expect(result).toBe(true)
    })

    it('should return false for wrong password', async () => {
      const hashed = await HashUtils.hashPassword('correct')
      const result = await HashUtils.compare('wrong', hashed)
      expect(result).toBe(false)
    })

    it('should return false for malformed stored hash', async () => {
      const result = await HashUtils.compare('password', 'invalid-no-colon')
      expect(result).toBe(false)
    })

    it('should return false for empty stored hash', async () => {
      const result = await HashUtils.compare('password', '')
      expect(result).toBe(false)
    })
  })

  describe('sha256', () => {
    it('should produce a consistent 64-char hex string', () => {
      const result = HashUtils.sha256('hello')
      expect(result).toHaveLength(64)
      expect(result).toMatch(/^[a-f0-9]{64}$/)
    })

    it('should be deterministic', () => {
      expect(HashUtils.sha256('test')).toBe(HashUtils.sha256('test'))
    })

    it('should produce different hashes for different inputs', () => {
      expect(HashUtils.sha256('a')).not.toBe(HashUtils.sha256('b'))
    })
  })
})
