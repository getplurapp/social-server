export const DeviceOutcomes = {
  // ===== Success =====

  // ===== Service/Auth failures =====
  MISSING_DEVICE_IDENTIFIER: {
    code: "DEVICE:MISSING_DEVICE_IDENTIFIER",
    message:
      "Missing Device Identifier",
  },
  INVALID_DEVICE_IDENTIFIER: {
    code: "DEVICE:INVALID_DEVICE_IDENTIFIER",
    message:
      "Invalid Device Identifier",
  },
} as const;

export type DeviceOutcomesKey = keyof typeof DeviceOutcomes;
export type DeviceOutcomesCode =
  (typeof DeviceOutcomes)[DeviceOutcomesKey]["code"];
