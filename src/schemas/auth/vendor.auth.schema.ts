import { z } from 'zod'
import { emailSchema, passwordSchema, objectIdSchema } from '../shared'

export const vendorLoginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, 'Password is required'),
})

export const vendorSetPasswordSchema = z.object({
  userId: objectIdSchema,
  newPassword: passwordSchema,
})

export const vendorRefreshSchema = z.object({
  userId: objectIdSchema,
  refreshToken: z.string().min(1, 'Refresh token is required'),
})

export const vendorResetPasswordSchema = z.object({
  email: emailSchema,
})

export type VendorLoginBody = z.infer<typeof vendorLoginSchema>
export type VendorSetPasswordBody = z.infer<typeof vendorSetPasswordSchema>
export type VendorRefreshBody = z.infer<typeof vendorRefreshSchema>
export type VendorResetPasswordBody = z.infer<typeof vendorResetPasswordSchema>
