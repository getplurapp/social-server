import { ServerClient } from 'postmark'
import { emailTemplates } from '../utils/email.templates'
import { AppConfig } from '../config/app.config'
import { createServiceLog } from '../logger/scoped'

const log = createServiceLog('EmailService')

export class EmailService {
  private readonly client?: ServerClient

  constructor() {
    if (AppConfig.demoMode) return
    if (!AppConfig.postmark.token) {
      throw new Error('POSTMARK_SERVER_TOKEN environment variable is not set')
    }
    this.client = new ServerClient(AppConfig.postmark.token)
  }

  async sendPasswordReset(toEmail: string, tempPassword: string): Promise<void> {
    if (AppConfig.demoMode) {
      log().info(
        { toEmail, tempPassword },
        'DEMO_MODE: password reset email (not actually sent)',
      )
      return
    }

    const { subject, html } = emailTemplates.passwordReset(tempPassword)
    await this.client!.sendEmail({
      From: AppConfig.postmark.fromEmail,
      To: toEmail,
      Subject: subject,
      HtmlBody: html,
      MessageStream: 'outbound',
    })
  }

  async sendWelcome(
    toEmail: string,
    name: string,
    tempPassword: string,
  ): Promise<void> {
    if (AppConfig.demoMode) {
      log().info(
        { toEmail, name, tempPassword },
        'DEMO_MODE: welcome email (not actually sent)',
      )
      return
    }

    const { subject, html } = emailTemplates.welcome(name, tempPassword)
    await this.client!.sendEmail({
      From: AppConfig.postmark.fromEmail,
      To: toEmail,
      Subject: subject,
      HtmlBody: html,
      MessageStream: 'outbound',
    })
  }
}
