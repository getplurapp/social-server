import { Request, Response, NextFunction } from 'express'
import { AppError } from '../utils/appError'
import { DeviceOutcomes } from '../constants/device/device.outcomes'

// UUID v4 (iOS/Android native + web crypto.randomUUID())
const UUID_V4 = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i

// Uppercase UUID (iOS format)
const UUID_UPPER = /^[0-9A-F]{8}-[0-9A-F]{4}-[0-9A-F]{4}-[0-9A-F]{4}-[0-9A-F]{12}$/

// Hex string 32-64 chars (Android ID, browser fingerprint hashes)
const HEX_ID = /^[0-9a-f]{32,64}$/i

function isValidDeviceId(id: string): boolean {
  return UUID_V4.test(id) || UUID_UPPER.test(id) || HEX_ID.test(id)
}

export const extractDeviceId = (req: Request, _res: Response, next: NextFunction) => {
  const raw = req.headers['x-device-id']

  if (raw) {
    req.deviceId = Array.isArray(raw) ? raw[0] : raw
  }

  next()
}

export const requireDeviceId = (req: Request, _res: Response, next: NextFunction) => {
  const id = req.deviceId || req.headers['x-device-id']

  if (!id || typeof id !== 'string') {
    throw AppError.BadRequest(
      DeviceOutcomes.MISSING_DEVICE_IDENTIFIER.code,
      DeviceOutcomes.MISSING_DEVICE_IDENTIFIER.message,
    )
  }

  if (!isValidDeviceId(id)) {
    throw AppError.BadRequest(
      DeviceOutcomes.INVALID_DEVICE_IDENTIFIER.code,
      DeviceOutcomes.INVALID_DEVICE_IDENTIFIER.message,
    )
  }

  next()
}
