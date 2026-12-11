import dotenv from 'dotenv';
import { z } from 'zod';

dotenv.config();

const isTestEnv = process.env.NODE_ENV === 'test';

const optionalString = z.preprocess((value) => {
  if (typeof value === 'string' && value.trim() === '') return undefined;
  return value;
}, z.string().optional());

const booleanFlag = z.preprocess((value) => {
  if (typeof value === 'boolean') return value;
  if (typeof value === 'string') {
    const normalized = value.trim().toLowerCase();
    if (normalized === 'true' || normalized === '1') return true;
    if (normalized === 'false' || normalized === '0' || normalized === '') return false;
  }
  return value;
}, z.boolean().default(false));

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(5000),
  DATABASE_URL: isTestEnv
    ? z.string().default('postgresql://localhost:5432/event_booking_test')
    : z.string().min(1, 'DATABASE_URL is required'),
  DIRECT_URL: optionalString,
  TEST_DATABASE_URL: z.string().optional(),
  JWT_SECRET: isTestEnv
    ? z.string().min(8).default('test-jwt-secret-key-for-tdd-kata')
    : z.string().min(16, 'JWT_SECRET must be at least 16 characters long'),
  JWT_EXPIRES_IN: z.string().default('1d'),
  CORS_ORIGIN: z.string().default('http://localhost:5173'),

  // Email / Nodemailer settings
  MAIL_MODE: z.enum(['test', 'smtp']).default('test'),
  MAIL_FROM: z.string().default('EventPulse <no-reply@eventpulse.local>'),
  SMTP_HOST: optionalString,
  SMTP_PORT: z.coerce.number().int().positive().default(587),
  SMTP_SECURE: booleanFlag,
  SMTP_USER: optionalString,
  SMTP_PASS: optionalString,
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  console.error('Invalid environment configuration:', parsed.error.flatten().fieldErrors);
  throw new Error('Invalid environment variables. Check server/.env against server/.env.example.');
}

export const env = parsed.data;
