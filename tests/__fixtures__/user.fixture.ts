import mongoose from 'mongoose'

export const VALID_USER_ID = new mongoose.Types.ObjectId().toString()
export const VALID_DEVICE_ID = 'a1b2c3d4-e5f6-4a7b-8c9d-0e1f2a3b4c5d'

export const validSignUpData = {
  username: 'testuser',
  email: 'test@example.com',
  fullName: 'Test User',
  password: 'SecurePass123!',
  phoneNumber: '5551234567',
}

export const validLoginData = {
  identifier: 'test@example.com',
  password: 'SecurePass123!',
}

export const mockUserDocument = {
  _id: new mongoose.Types.ObjectId(VALID_USER_ID),
  username: 'testuser',
  email: 'test@example.com',
  phoneNumber: '+15551234567',
  fullName: 'Test User',
  password: 'hashed:password',
  failedLoginAttempts: 0,
  lockedUntil: null,
  createdAt: new Date('2025-01-01'),
  updatedAt: new Date('2025-01-01'),
  toObject() {
    return { ...this }
  },
}

export const mockPendingUserDocument = {
  _id: new mongoose.Types.ObjectId(),
  username: 'testuser',
  email: 'test@example.com',
  fullName: 'Test User',
  password: 'hashed:password',
  phoneNumber: '5551234567',
  createdAt: new Date(),
}

export const mockTokens = {
  accessToken: 'mock-access-token',
  refreshToken: 'mock-refresh-token',
}
