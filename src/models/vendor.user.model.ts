import mongoose, { Schema, Document, model } from 'mongoose'

export interface IVendorUser extends Document {
  name: string
  email: string
  password: string
  vendorId: mongoose.Types.ObjectId // Ref: Vendor
  permissions: ('ORG_ADMIN' | 'EVENT_MANAGER' | 'SCAN_TICKETS')[]
  mustChangePassword: boolean
  isActive: boolean
  failedLoginAttempts: number
  lockedUntil: Date | null
}

const VendorUserSchema = new Schema<IVendorUser>(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    password: {
      type: String,
      required: true,
    },
    vendorId: {
      type: Schema.Types.ObjectId,
      ref: 'Vendor',
      required: true,
    },
    permissions: [
      {
        type: String,
        enum: ['ORG_ADMIN', 'EVENT_MANAGER', 'SCAN_TICKETS'],
        default: ['SCAN_TICKETS'],
      },
    ],
    mustChangePassword: {
      type: Boolean,
      default: true,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    failedLoginAttempts: { type: Number, default: 0 },
    lockedUntil: { type: Date, default: null },
  },
  {
    timestamps: true,
    collection: 'vendor_users', // Explicitly separate from standard users
  },
)

export const VendorUser = model<IVendorUser>('VendorUser', VendorUserSchema)
