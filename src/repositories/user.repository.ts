import User, { IUser } from '../models/user.model'
import { BaseRepository } from './base.repository'
import { NormalizeUtils } from '../utils/normalize'

export class UserRepository extends BaseRepository<IUser> {
  constructor() {
    super(User)
  }

  /**
   * Finds a user by email, username, or phone number.
   * Centralizes normalization logic.
   */
  async findUserByAnyIdentifier(identifier: string): Promise<IUser | null> {
    const isEmail = identifier.includes('@')
    const normalized = isEmail
      ? NormalizeUtils.email(identifier)
      : NormalizeUtils.username(identifier)

    return this.findOne({
      $or: [
        { email: normalized },
        { username: normalized },
        { phoneNumber: identifier },
      ],
    })
  }

  async findConflictingFields(
    email: string,
    username: string,
    phoneNumber: string,
  ): Promise<string[]> {
    const normalizedEmail = NormalizeUtils.email(email)
    const normalizedUsername = NormalizeUtils.username(username)

    const conflicts = await this.model
      .find({
        $or: [
          { email: normalizedEmail },
          { username: normalizedUsername },
          { phoneNumber },
        ],
      })
      .select('email username phoneNumber')
      .lean()
      .exec()

    const fields: string[] = []
    for (const user of conflicts) {
      if (user.email === normalizedEmail && !fields.includes('email'))
        fields.push('email')
      if (user.username === normalizedUsername && !fields.includes('username'))
        fields.push('username')
      if (user.phoneNumber === phoneNumber && !fields.includes('phoneNumber'))
        fields.push('phoneNumber')
    }
    return fields
  }
}
