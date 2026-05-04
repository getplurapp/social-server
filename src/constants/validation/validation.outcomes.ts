export const ValidationOutcomes = {
  REQUEST_VALIDATION_FAILED: {
    code: 'VALIDATION:REQUEST_FAILED',
    message: 'Request validation failed',
  },
  INTERNAL_VALIDATION_ERROR: {
    code: 'VALIDATION:INTERNAL_ERROR',
    message: 'Validation processing error',
  },
} as const

export type ValidationOutcomeKey = keyof typeof ValidationOutcomes
export type ValidationOutcomeCode =
  (typeof ValidationOutcomes)[ValidationOutcomeKey]['code']
