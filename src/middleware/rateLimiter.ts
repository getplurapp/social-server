import rateLimit from 'express-rate-limit'
import RedisStore from 'rate-limit-redis'
import redis from '../config/redis.config'
import { AppError } from '../utils/appError'
import { RateLimitOutcomes } from '../constants/rateLimit/rateLimit.outcomes'

const createStore = (prefix: string) =>
  new RedisStore({
    // @ts-expect-error - ioredis compatibility
    sendCommand: (...args: string[]) => redis.call(...args),
    prefix: `rl:${prefix}:`,
  })

export const authLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hour
  max: 15,
  store: createStore('auth'),
  handler: (req, _res, next) => {
    next(
      AppError.TooManyRequests(
        RateLimitOutcomes.AUTH_LIMIT_HIT.code,
        RateLimitOutcomes.AUTH_LIMIT_HIT.message,
      ),
    )
  },
})

export const userSmsLimiter = rateLimit({
  windowMs: 24 * 60 * 60 * 1000, // 24 hours
  max: 5,
  store: createStore('sms'),
  handler: (req, _res, next) => {
    next(
      AppError.TooManyRequests(
        RateLimitOutcomes.SMS_LIMIT_HIT.code,
        RateLimitOutcomes.SMS_LIMIT_HIT.message,
      ),
    )
  },
})

export const socialFeedLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 mins
  max: 500,
  store: createStore('feed'),
  handler: (req, _res, next) => {
    next(
      AppError.TooManyRequests(
        RateLimitOutcomes.FEED_LIMIT_HIT.code,
        RateLimitOutcomes.FEED_LIMIT_HIT.message,
      ),
    )
  },
})
