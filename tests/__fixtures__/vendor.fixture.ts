import mongoose from 'mongoose'

export const VALID_VENDOR_ID = new mongoose.Types.ObjectId().toString()
export const VALID_VENDOR_USER_ID = new mongoose.Types.ObjectId().toString()
export const VALID_DEVICE_ID = 'a1b2c3d4-e5f6-4a7b-8c9d-0e1f2a3b4c5d'

export const validOnboardingData = {
  companyName: 'Test Company',
  slug: 'test-company',
  ownerName: 'John Owner',
  ownerEmail: 'owner@testcompany.com',
}

export const validVendorLoginData = {
  email: 'owner@testcompany.com',
  password: 'SecurePass123!',
}

export const mockVendorDocument = {
  _id: new mongoose.Types.ObjectId(VALID_VENDOR_ID),
  companyName: 'Test Company',
  slug: 'test-company',
  status: 'active' as const,
  ownerId: new mongoose.Types.ObjectId(VALID_VENDOR_USER_ID),
  createdAt: new Date('2025-01-01'),
  updatedAt: new Date('2025-01-01'),
  toObject() {
    return { ...this }
  },
}

export const mockVendorUserDocument = {
  _id: new mongoose.Types.ObjectId(VALID_VENDOR_USER_ID),
  name: 'John Owner',
  email: 'owner@testcompany.com',
  password: 'hashed:password',
  vendorId: new mongoose.Types.ObjectId(VALID_VENDOR_ID),
  permissions: ['ORG_ADMIN'] as const,
  mustChangePassword: false,
  isActive: true,
  failedLoginAttempts: 0,
  lockedUntil: null,
  toObject() {
    return { ...this }
  },
}

export const mockVendorUserMustChangePassword = {
  ...mockVendorUserDocument,
  _id: new mongoose.Types.ObjectId(),
  mustChangePassword: true,
  toObject() {
    return { ...this }
  },
}

export const mockTokens = {
  accessToken: 'mock-vendor-access-token',
  refreshToken: 'mock-vendor-refresh-token',
}

export const createVendorUserData = {
  name: 'New Team Member',
  email: 'member@testcompany.com',
  permissions: ['EVENT_MANAGER'] as ('ORG_ADMIN' | 'EVENT_MANAGER' | 'SCAN_TICKETS')[],
}
