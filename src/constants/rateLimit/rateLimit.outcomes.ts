export const RateLimitOutcomes = {
  GLOBAL_LIMIT_HIT: {
    code: 'RATE:GLOBAL_LIMIT_HIT',
    message: 'Too many requests. Please slow down and try again later.',
  },
  AUTH_LIMIT_HIT: {
    code: 'RATE:AUTH_LIMIT_HIT',
    message: 'Too many login or signup attempts. Please try again in an hour.',
  },
  SMS_LIMIT_HIT: {
    code: 'RATE:SMS_LIMIT_HIT',
    message: 'Daily SMS limit reached. Please try again tomorrow.',
  },
  FEED_LIMIT_HIT: {
    code: 'RATE:FEED_LIMIT_HIT',
    message: 'You are scrolling a bit too fast! Take a breath.',
  },
}
