import mongoose, { Schema, Document, model } from 'mongoose'

export interface IVendorSession extends Document {
  vendorUserId: mongoose.Types.ObjectId
  deviceId: string
  refreshToken: string
  expiresAt: Date
}

const VendorSessionSchema = new Schema<IVendorSession>(
  {
    vendorUserId: {
      type: Schema.Types.ObjectId,
      ref: 'VendorUser',
      required: true,
    },
    deviceId: { type: String, required: true },
    refreshToken: { type: String, required: true },
    expiresAt: { type: Date, required: true },
  },
  { timestamps: true, collection: 'vendor_sessions' },
)

// Index for automatic cleanup of expired sessions
VendorSessionSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 })
// Ensure one session per device per user
VendorSessionSchema.index({ vendorUserId: 1, deviceId: 1 }, { unique: true })

export const VendorSession = model<IVendorSession>(
  'VendorSession',
  VendorSessionSchema,
)
