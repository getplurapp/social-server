import { z } from 'zod'
import {
  emailSchema,
  passwordSchema,
  phoneNumberSchema,
  objectIdSchema,
} from '../shared'

export const userSignUpSchema = z.object({
  username: z.string().min(3).max(20).trim().toLowerCase(),
  email: emailSchema,
  fullName: z.string().min(2).trim(),
  password: passwordSchema,
  phoneNumber: phoneNumberSchema,
})

export const userUpdatePendingPhoneSchema = z.object({
  pendingUserId: objectIdSchema,
  phoneNumber: phoneNumberSchema,
})

export const userRequestSmsSchema = z.object({
  phoneNumber: phoneNumberSchema,
})

export const userLoginSchema = z.object({
  identifier: z.string().min(1, 'Required'),
  password: z.string().min(1, 'Required'),
})

export const userVerifySmsSchema = z.object({
  phoneNumber: phoneNumberSchema,
  code: z.string().length(6),
})

export const userForgotPasswordRequestSchema = z.object({
  identifier: z.string().min(1, 'Required'),
})

export const userForgotPasswordVerifySchema = z.object({
  identifier: z.string().min(1, 'Required'),
  code: z.string().length(6),
})

export const userResetConfirmSchema = z.object({
  resetToken: z.string().min(1),
  password: passwordSchema,
})

export const userRefreshSchema = z.object({
  userId: objectIdSchema,
  refreshToken: z.string().min(1),
})

export type UserSignUpBody = z.infer<typeof userSignUpSchema>
export type UserLoginBody = z.infer<typeof userLoginSchema>
export type UserVerifySmsBody = z.infer<typeof userVerifySmsSchema>
export type UserRefreshBody = z.infer<typeof userRefreshSchema>
export type UserResetConfirmBody = z.infer<typeof userResetConfirmSchema>
export type UserUpdatePendingPhoneBody = z.infer<
  typeof userUpdatePendingPhoneSchema
>
export type UserRequestSmsBody = z.infer<typeof userRequestSmsSchema>
export type UserForgotPasswordRequestBody = z.infer<
  typeof userForgotPasswordRequestSchema
>
export type UserForgotPasswordVerifyBody = z.infer<
  typeof userForgotPasswordVerifySchema
>
