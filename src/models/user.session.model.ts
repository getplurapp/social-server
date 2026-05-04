import { Schema, model, Document, Types } from 'mongoose'

export interface IUserSession extends Document {
  user: Types.ObjectId // Strictly references the User collection
  refreshToken: string
  deviceId: string
  lastUsedAt: Date
  expiresAt: Date
}

const userSessionSchema = new Schema<IUserSession>(
  {
    user: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    refreshToken: {
      type: String,
      required: true,
      index: true,
    },
    deviceId: {
      type: String,
      required: true,
    },
    lastUsedAt: {
      type: Date,
      default: Date.now,
    },
    expiresAt: {
      type: Date,
      required: true,
    },
  },
  { timestamps: true, collection: 'user_sessions' },
)

// TTL Index for automatic cleanup
userSessionSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 })

// Ensure one session per user per device
userSessionSchema.index({ user: 1, deviceId: 1 }, { unique: true })

export const UserSession = model<IUserSession>('UserSession', userSessionSchema)
