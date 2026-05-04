import { NormalizeUtils } from '../../src/utils/normalize'

describe('NormalizeUtils', () => {
  describe('email', () => {
    it('should lowercase and trim', () => {
      expect(NormalizeUtils.email('  Test@EXAMPLE.com  ')).toBe('test@example.com')
    })
  })

  describe('username', () => {
    it('should lowercase and trim', () => {
      expect(NormalizeUtils.username('  TestUser  ')).toBe('testuser')
    })
  })
})
