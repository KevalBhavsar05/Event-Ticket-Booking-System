import { z } from 'zod';

const emailFieldSchema = z
  .string({ required_error: 'Email is required' })
  .trim()
  .email('Invalid email address')
  .transform((value) => value.toLowerCase());

const newPasswordFieldSchema = z
  .string({ required_error: 'Password is required' })
  .min(6, 'Password must be at least 6 characters long')
  .max(100, 'Password must be at most 100 characters long');

export const registerSchema = z.object({
  name: z
    .string({ required_error: 'Name is required' })
    .trim()
    .min(2, 'Name must be at least 2 characters long')
    .max(100, 'Name must be at most 100 characters long'),
  email: emailFieldSchema,
  password: newPasswordFieldSchema,
});

export const loginSchema = z.object({
  email: emailFieldSchema,
  password: z
    .string({ required_error: 'Password is required' })
    .min(1, 'Password is required'),
});

export const forgotPasswordSchema = z.object({
  email: emailFieldSchema,
});

export const resetPasswordSchema = z.object({
  email: emailFieldSchema,
  otp: z
    .string({ required_error: 'OTP is required' })
    .trim()
    .regex(/^\d{6}$/, 'OTP must be a 6-digit numeric code'),
  newPassword: newPasswordFieldSchema,
});

export type RegisterRequestBody = z.infer<typeof registerSchema>;
export type LoginRequestBody = z.infer<typeof loginSchema>;
export type ForgotPasswordRequestBody = z.infer<typeof forgotPasswordSchema>;
export type ResetPasswordRequestBody = z.infer<typeof resetPasswordSchema>;
