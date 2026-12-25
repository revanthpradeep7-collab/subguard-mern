import { z } from 'zod';
import { SUPPORTED_CURRENCIES } from '../utils/billing.js';

export const registerSchema = z.object({
  body: z.object({
    name: z.string().trim().min(2, 'Name must be at least 2 characters').max(60),
    email: z.string().trim().toLowerCase().email('Please provide a valid email address'),
    password: z
      .string()
      .min(8, 'Password must be at least 8 characters')
      .max(128, 'Password is too long'),
    monthlyBudget: z.coerce.number().positive('Budget must be greater than 0').max(1000000).optional(),
    currency: z.enum(SUPPORTED_CURRENCIES).optional(),
  }),
});

export const loginSchema = z.object({
  body: z.object({
    email: z.string().trim().toLowerCase().email('Please provide a valid email address'),
    password: z.string().min(1, 'Password is required'),
  }),
});

export const updateProfileSchema = z
  .object({
    body: z
      .object({
        name: z.string().trim().min(2, 'Name must be at least 2 characters').max(60).optional(),
        monthlyBudget: z.coerce
          .number()
          .positive('Monthly budget must be greater than 0')
          .max(1000000, 'Monthly budget is too large')
          .optional(),
        currency: z.enum(SUPPORTED_CURRENCIES).optional(),
      })
      .refine((data) => Object.keys(data).length > 0, {
        message: 'Provide at least one profile field to update',
      }),
  });
