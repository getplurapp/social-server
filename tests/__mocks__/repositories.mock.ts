export function createMockRepository() {
  return {
    find: jest.fn(),
    findOne: jest.fn(),
    findOneAndUpdate: jest.fn(),
    findById: jest.fn(),
    findByIdAndUpdate: jest.fn(),
    create: jest.fn(),
    updateById: jest.fn(),
    deleteOne: jest.fn(),
    deleteById: jest.fn(),
    deleteMany: jest.fn(),
  }
}

export function createMockUserRepository() {
  return {
    ...createMockRepository(),
    findUserByAnyIdentifier: jest.fn(),
    findConflictingFields: jest.fn(),
  }
}

export function createMockPendingUserRepository() {
  return {
    ...createMockRepository(),
    findConflictingFields: jest.fn(),
    pendingUserUpsertByPhoneNumber: jest.fn(),
  }
}

export function createMockVendorRepository() {
  return {
    ...createMockRepository(),
    findBySlug: jest.fn(),
  }
}

export function createMockVendorUserRepository() {
  return {
    ...createMockRepository(),
    findByEmail: jest.fn(),
    findWithVendor: jest.fn(),
  }
}

export function createMockSessionRepository() {
  return {
    ...createMockRepository(),
    upsertSession: jest.fn(),
  }
}
