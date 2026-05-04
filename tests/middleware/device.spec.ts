import { extractDeviceId, requireDeviceId } from '../../src/middleware/device'
import { createMockRequest, createMockResponse, createMockNext } from '../__mocks__/express.mock'

describe('device middleware', () => {
  describe('extractDeviceId', () => {
    it('should set req.deviceId from header', () => {
      const req = createMockRequest({
        headers: { 'x-device-id': 'abc-123-def-456' },
      })
      const next = createMockNext()

      extractDeviceId(req, createMockResponse(), next)

      expect(req.deviceId).toBe('abc-123-def-456')
      expect(next).toHaveBeenCalled()
    })

    it('should call next even without header', () => {
      const req = createMockRequest({ headers: {} })
      const next = createMockNext()

      extractDeviceId(req, createMockResponse(), next)

      expect(next).toHaveBeenCalled()
    })
  })

  describe('requireDeviceId', () => {
    it('should call next for valid UUID v4', () => {
      const req = createMockRequest({
        deviceId: 'a1b2c3d4-e5f6-4a7b-8c9d-0e1f2a3b4c5d',
        headers: { 'x-device-id': 'a1b2c3d4-e5f6-4a7b-8c9d-0e1f2a3b4c5d' },
      } as any)
      const next = createMockNext()

      requireDeviceId(req, createMockResponse(), next)

      expect(next).toHaveBeenCalledWith()
    })

    it('should call next for valid uppercase UUID (iOS)', () => {
      const req = createMockRequest({
        deviceId: 'A1B2C3D4-E5F6-4A7B-8C9D-0E1F2A3B4C5D',
        headers: { 'x-device-id': 'A1B2C3D4-E5F6-4A7B-8C9D-0E1F2A3B4C5D' },
      } as any)
      const next = createMockNext()

      requireDeviceId(req, createMockResponse(), next)

      expect(next).toHaveBeenCalledWith()
    })

    it('should call next for valid hex string (32-64 chars)', () => {
      const hex = 'a'.repeat(32)
      const req = createMockRequest({
        deviceId: hex,
        headers: { 'x-device-id': hex },
      } as any)
      const next = createMockNext()

      requireDeviceId(req, createMockResponse(), next)

      expect(next).toHaveBeenCalledWith()
    })

    it('should throw when no device id present', () => {
      const req = createMockRequest({ headers: {} })
      delete (req as any).deviceId
      const next = createMockNext()

      expect(() => requireDeviceId(req, createMockResponse(), next)).toThrow(
        expect.objectContaining({ code: 'DEVICE:MISSING_DEVICE_IDENTIFIER' }),
      )
    })

    it('should throw for invalid format', () => {
      const req = createMockRequest({
        deviceId: 'short',
        headers: { 'x-device-id': 'short' },
      } as any)
      const next = createMockNext()

      expect(() => requireDeviceId(req, createMockResponse(), next)).toThrow(
        expect.objectContaining({ code: 'DEVICE:INVALID_DEVICE_IDENTIFIER' }),
      )
    })
  })
})
