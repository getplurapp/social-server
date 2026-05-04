import { model, Schema, Document } from 'mongoose'

export interface IPendingUser extends Document {
  username: string
  email: string
  fullName: string
  password: string
  phoneNumber: string
  createdAt: Date
}

const PendingUserSchema = new Schema<IPendingUser>({
  username: { type: String, required: true, unique: true, trim: true },
  email: {
    type: String,
    required: true,
    unique: true,
    lowercase: true,
    trim: true,
  },
  fullName: { type: String, required: true, trim: true },
  password: { type: String, required: true },
  phoneNumber: {
    type: String,
    required: true,
    unique: true,
    index: true, // Optimized for SMS verification lookups
  },
  createdAt: {
    type: Date,
    default: Date.now,
    expires: 86400, // 24-hour cleanup
  },
})

export default model<IPendingUser>('PendingUser', PendingUserSchema, 'pending_users')
