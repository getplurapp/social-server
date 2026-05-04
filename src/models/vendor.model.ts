import mongoose, { Schema, Document, model } from 'mongoose'

export interface IVendor extends Document {
  companyName: string
  slug: string
  status: 'pending' | 'active' | 'suspended'
  ownerId: mongoose.Types.ObjectId // Ref: VendorUser
  stripeAccountId?: string
  createdAt: Date
  updatedAt: Date
}

const VendorSchema = new Schema<IVendor>(
  {
    companyName: {
      type: String,
      required: true,
      trim: true,
    },
    slug: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
    },
    status: {
      type: String,
      enum: ['pending', 'active', 'suspended'],
      default: 'active',
    },
    ownerId: {
      type: Schema.Types.ObjectId,
      ref: 'VendorUser',
      required: true,
    },
    stripeAccountId: {
      type: String,
      default: null,
    },
  },
  { timestamps: true, collection: 'vendors' },
)

export const Vendor = model<IVendor>('Vendor', VendorSchema)
