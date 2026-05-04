declare namespace NodeJS {
  interface ProcessEnv {
    PORT?: string
    NODE_ENV?: string
    DEMO_MODE?: string
    MONGO_URI: string
    ACCESS_TOKEN_SECRET: string
    REFRESH_TOKEN_SECRET: string
    PASSWORD_RESET_TOKEN_SECRET: string
    SSL_KEY_PATH: string
    SSL_CERT_PATH: string
    STRIPE_PUBLISHABLE_KEY_TEST: string
    STRIPE_SECRET_KEY_TEST: string
    TWILIO_ACCOUNT_SID?: string
    TWILIO_AUTH_TOKEN?: string
    TWILIO_SERVICE_SID?: string
    REDIS_URL: string
    POSTMARK_SERVER_TOKEN?: string
    POSTMARK_FROM_EMAIL?: string
  }
}
