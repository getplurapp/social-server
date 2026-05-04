import { z } from 'zod'
import { emailSchema } from '../shared'

export const createVendorUserSchema = z.object({
  name: z.string().trim().min(1, 'Name is required'),
  email: emailSchema,
  permissions: z
    .array(z.enum(['ORG_ADMIN', 'EVENT_MANAGER', 'SCAN_TICKETS']))
    .min(1, 'At least one permission is required'),
})

export const updateVendorUserSchema = z.object({
  name: z.string().trim().min(1, 'Name is required').optional(),
  permissions: z
    .array(z.enum(['ORG_ADMIN', 'EVENT_MANAGER', 'SCAN_TICKETS']))
    .min(1, 'At least one permission is required')
    .optional(),
})

export type CreateVendorUserBody = z.infer<typeof createVendorUserSchema>
export type UpdateVendorUserBody = z.infer<typeof updateVendorUserSchema>
