import { Schema, model, Document } from 'mongoose'

export interface IUser extends Document {
  username: string
  email: string
  phoneNumber: string
  fullName: string
  password: string
  failedLoginAttempts: number
  lockedUntil: Date | null
  createdAt: Date
  updatedAt: Date
}

const UserSchema = new Schema<IUser>(
  {
    username: { type: String, required: true, unique: true, trim: true },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    phoneNumber: { type: String, required: true, unique: true },
    fullName: { type: String, required: true, trim: true },
    password: { type: String, required: true },
    failedLoginAttempts: { type: Number, default: 0 },
    lockedUntil: { type: Date, default: null },
  },
  { timestamps: true, collection: 'users' },
)

export default model<IUser>('User', UserSchema)
