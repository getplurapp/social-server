import { randomBytes, pbkdf2, timingSafeEqual, createHash } from 'node:crypto'
import { promisify } from 'node:util'

const pbkdf2Async = promisify(pbkdf2)

export class HashUtils {
  private static readonly SALT_LENGTH = 16
  private static readonly ITERATIONS = 100_000
  private static readonly KEY_LENGTH = 64
  private static readonly DIGEST = 'sha512'

  /**
   * Hashes a password using salt and pbkdf2.
   * Async to prevent blocking the Event Loop.
   */
  static async hashPassword(password: string): Promise<string> {
    const salt = randomBytes(HashUtils.SALT_LENGTH).toString('hex')
    const hash = await pbkdf2Async(
      password,
      salt,
      HashUtils.ITERATIONS,
      HashUtils.KEY_LENGTH,
      HashUtils.DIGEST,
    )
    return `${salt}:${hash.toString('hex')}`
  }

  /**
   * Validate a password against a stored hash using timingSafeEqual.
   */
  static async compare(password: string, stored: string): Promise<boolean> {
    const [salt, hash] = stored.split(':')
    if (!salt || !hash) return false

    const hashToCompare = await pbkdf2Async(
      password,
      salt,
      HashUtils.ITERATIONS,
      HashUtils.KEY_LENGTH,
      HashUtils.DIGEST,
    )

    const storedHashBuffer = Buffer.from(hash, 'hex')

    // timingSafeEqual prevents timing attacks by always taking the same time to compare
    return timingSafeEqual(hashToCompare, storedHashBuffer)
  }

  static sha256(value: string): string {
    return createHash('sha256').update(value).digest('hex')
  }
}
