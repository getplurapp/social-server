import { z } from 'zod'
import { emailSchema } from '../shared'

export const vendorOnboardingSchema = z.object({
  companyName: z.string().trim().min(1, 'Company name is required'),
  slug: z
    .string()
    .trim()
    .min(1, 'Slug is required')
    .max(50)
    .toLowerCase()
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Slug must be lowercase alphanumeric with hyphens'),
  ownerName: z.string().trim().min(1, 'Owner name is required'),
  ownerEmail: emailSchema,
})

export type VendorOnboardingBody = z.infer<typeof vendorOnboardingSchema>
