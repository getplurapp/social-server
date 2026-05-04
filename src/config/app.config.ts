export const AppConfig = {
  demoMode: process.env.DEMO_MODE === 'true',
  twilio: {
    accountSid: process.env.TWILIO_ACCOUNT_SID ?? '',
    authToken: process.env.TWILIO_AUTH_TOKEN ?? '',
    verifyServiceSid: process.env.TWILIO_SERVICE_SID ?? '',
  },
  postmark: {
    token: process.env.POSTMARK_SERVER_TOKEN ?? '',
    fromEmail: process.env.POSTMARK_FROM_EMAIL ?? 'noreply@example.com',
  },
}
