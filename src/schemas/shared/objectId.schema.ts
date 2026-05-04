import { z } from 'zod'

export const objectIdSchema = z
  .string()
  .length(24, 'Invalid ObjectId length')
  .regex(/^[0-9a-fA-F]{24}$/, 'Invalid ObjectId format')
