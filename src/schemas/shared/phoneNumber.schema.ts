import { z } from 'zod'

export const phoneNumberSchema = z
  .string()
  .trim()
  .regex(/^([2-9]\d{2})([2-9]\d{2})(\d{4})$/, {
    message: 'Phone number is not valid',
  })