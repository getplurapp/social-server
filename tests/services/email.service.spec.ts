import '../../tests/__mocks__/logger.mock'

const mockSendEmail = jest.fn()
jest.mock('postmark', () => ({
  ServerClient: jest.fn().mockImplementation(() => ({
    sendEmail: mockSendEmail,
  })),
}))

let demoModeFlag = false
let postmarkToken = 'test-postmark-token'
jest.mock('../../src/config/app.config', () => ({
  AppConfig: {
    get demoMode() {
      return demoModeFlag
    },
    twilio: { accountSid: '', authToken: '', verifyServiceSid: '' },
    postmark: {
      get token() {
        return postmarkToken
      },
      fromEmail: 'noreply@example.com',
    },
  },
}))

import { EmailService } from '../../src/services/email.service'

describe('EmailService', () => {
  beforeEach(() => {
    demoModeFlag = false
    postmarkToken = 'test-postmark-token'
    mockSendEmail.mockReset()
    mockSendEmail.mockResolvedValue({ MessageID: 'mid' })
  })

  describe('production (non-demo)', () => {
    it('should throw at construction when token is missing', () => {
      postmarkToken = ''
      expect(() => new EmailService()).toThrow(
        'POSTMARK_SERVER_TOKEN environment variable is not set',
      )
    })

    it('should call Postmark on sendWelcome', async () => {
      const service = new EmailService()
      await service.sendWelcome('to@example.com', 'Alice', 'TempPass1!')

      expect(mockSendEmail).toHaveBeenCalledWith(
        expect.objectContaining({
          From: 'noreply@example.com',
          To: 'to@example.com',
          MessageStream: 'outbound',
        }),
      )
    })

    it('should call Postmark on sendPasswordReset', async () => {
      const service = new EmailService()
      await service.sendPasswordReset('to@example.com', 'TempPass1!')

      expect(mockSendEmail).toHaveBeenCalledWith(
        expect.objectContaining({
          To: 'to@example.com',
          MessageStream: 'outbound',
        }),
      )
    })
  })

  describe('demo mode', () => {
    beforeEach(() => {
      demoModeFlag = true
    })

    it('should construct without a Postmark token', () => {
      postmarkToken = ''
      expect(() => new EmailService()).not.toThrow()
    })

    it('should not call Postmark on sendWelcome', async () => {
      const service = new EmailService()
      await service.sendWelcome('to@example.com', 'Alice', 'TempPass1!')

      expect(mockSendEmail).not.toHaveBeenCalled()
    })

    it('should not call Postmark on sendPasswordReset', async () => {
      const service = new EmailService()
      await service.sendPasswordReset('to@example.com', 'TempPass1!')

      expect(mockSendEmail).not.toHaveBeenCalled()
    })
  })
})
