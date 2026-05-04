import Redis from 'ioredis'
import { createMiddlewareLog } from '../logger/scoped'

const log = createMiddlewareLog('redis')
const REDIS_URL = process.env.REDIS_URL || 'redis://127.0.0.1:6379'

const redis = new Redis(REDIS_URL, {
  maxRetriesPerRequest: 3,
  connectTimeout: 10000,
})

redis.on('connect', () => log().info('Redis connected successfully'))
redis.on('error', (err) => log().error({ err }, 'Redis connection error'))

export default redis
