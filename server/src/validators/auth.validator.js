import { z } from 'zod';

export const registerSchema = z.object({
  body: z.object({
    name: z.string().trim().min(2, 'Name must be at least 2 characters').max(80),
    email: z.string().trim().email('Please provide a valid email address').toLowerCase(),
    password: z
      .string()
      .min(8, 'Password must be at least 8 characters')
      .max(72, 'Password is too long'),
  }),
});

export const loginSchema = z.object({
  body: z.object({
    email: z.string().trim().email('Please provide a valid email address').toLowerCase(),
    password: z.string().min(1, 'Password is required'),
  }),
});

export const updatePreferencesSchema = z.object({
  body: z.object({
    name: z.string().trim().min(2).max(80).optional(),
    alertWindowDays: z.coerce
      .number()
      .int('Alert window must be a whole number of days')
      .min(1, 'Minimum alert window is 1 day')
      .max(60, 'Maximum alert window is 60 days')
      .optional(),
  }),
});
