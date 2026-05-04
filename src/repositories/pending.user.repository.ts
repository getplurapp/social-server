import PendingUser, { IPendingUser } from '../models/pending.user.model'
import { BaseRepository } from './base.repository'
import { NormalizeUtils } from '../utils/normalize'

export class PendingUserRepository extends BaseRepository<IPendingUser> {
  constructor() {
    super(PendingUser)
  }

  async findConflictingFields(
    email: string,
    username: string,
    excludePhoneNumber: string,
  ): Promise<string[]> {
    const normalizedEmail = NormalizeUtils.email(email)
    const normalizedUsername = NormalizeUtils.username(username)

    const conflicts = await this.model
      .find({
        phoneNumber: { $ne: excludePhoneNumber },
        $or: [
          { email: normalizedEmail },
          { username: normalizedUsername },
        ],
      })
      .select('email username')
      .lean()
      .exec()

    const fields: string[] = []
    for (const user of conflicts) {
      if (user.email === normalizedEmail && !fields.includes('email'))
        fields.push('email')
      if (user.username === normalizedUsername && !fields.includes('username'))
        fields.push('username')
    }
    return fields
  }

  /**
   * Upserts pending user data.
   * Note: The password should be hashed BEFORE calling this in the service
   * to keep the repository focused purely on data access.
   */
  async pendingUserUpsertByPhoneNumber(
    phoneNumber: string,
    username: string,
    email: string,
    fullName: string,
    hashedPassword: string,
  ): Promise<IPendingUser> {
    const query = { phoneNumber }
    const update = {
      username: NormalizeUtils.username(username),
      email: NormalizeUtils.email(email),
      fullName: fullName.trim(),
      password: hashedPassword,
      createdAt: new Date(), // Refresh the 24h TTL clock on update
    }

    // Use findOneAndUpdate from BaseRepository
    const result = await this.findOneAndUpdate(query, update, {
      upsert: true,
      new: true,
      runValidators: true,
    })

    if (!result) {
      // This should technically never happen with an upsert,
      // but Mongoose types require the check.
      throw new Error('Failed to upsert pending user')
    }

    return result
  }
}
