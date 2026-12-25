import { z } from 'zod';
import {
  BILLING_CYCLES,
  SUBSCRIPTION_CATEGORIES,
  SUBSCRIPTION_STATUSES,
} from '../utils/billing.js';

const objectIdRegex = /^[0-9a-fA-F]{24}$/;

const optionalUrlSchema = z
  .string()
  .trim()
  .max(300, 'URL must be at most 300 characters')
  .refine(
    (value) => {
      if (!value) return true;
      try {
        const parsed = new URL(value);
        return parsed.protocol === 'http:' || parsed.protocol === 'https:';
      } catch {
        return false;
      }
    },
    { message: 'Website URL must start with http:// or https://' }
  )
  .optional()
  .default('');

const dateSchema = z.coerce
  .date({ errorMap: () => ({ message: 'Please provide a valid renewal date' }) })
  .refine((date) => !Number.isNaN(date.getTime()), { message: 'Invalid date' });

export const subscriptionIdSchema = z.object({
  params: z.object({
    id: z.string().regex(objectIdRegex, 'Invalid subscription ID format'),
  }),
});

export const createSubscriptionSchema = z.object({
  body: z.object({
    name: z.string().trim().min(1, 'Subscription name is required').max(80),
    provider: z.string().trim().max(80).optional().default(''),
    category: z.enum(SUBSCRIPTION_CATEGORIES).default('Other'),
    amount: z.coerce
      .number({ invalid_type_error: 'Amount must be a number' })
      .positive('Amount must be greater than 0')
      .max(1000000, 'Amount must be at most 1,000,000'),
    billingCycle: z.enum(BILLING_CYCLES).default('monthly'),
    nextRenewalDate: dateSchema,
    status: z.enum(SUBSCRIPTION_STATUSES).default('active'),
    reminderDays: z.coerce.number().int().min(0).max(90).optional().default(7),
    websiteUrl: optionalUrlSchema,
    notes: z.string().trim().max(500).optional().default(''),
  }),
});

export const updateSubscriptionSchema = z.object({
  params: z.object({
    id: z.string().regex(objectIdRegex, 'Invalid subscription ID format'),
  }),
  body: z
    .object({
      name: z.string().trim().min(1, 'Subscription name is required').max(80).optional(),
      provider: z.string().trim().max(80).optional(),
      category: z.enum(SUBSCRIPTION_CATEGORIES).optional(),
      amount: z.coerce
        .number({ invalid_type_error: 'Amount must be a number' })
        .positive('Amount must be greater than 0')
        .max(1000000, 'Amount must be at most 1,000,000')
        .optional(),
      billingCycle: z.enum(BILLING_CYCLES).optional(),
      nextRenewalDate: dateSchema.optional(),
      status: z.enum(SUBSCRIPTION_STATUSES).optional(),
      reminderDays: z.coerce.number().int().min(0).max(90).optional(),
      websiteUrl: z
        .string()
        .trim()
        .max(300, 'URL must be at most 300 characters')
        .refine(
          (value) => {
            if (!value) return true;
            try {
              const parsed = new URL(value);
              return parsed.protocol === 'http:' || parsed.protocol === 'https:';
            } catch {
              return false;
            }
          },
          { message: 'Website URL must start with http:// or https://' }
        )
        .optional(),
      notes: z.string().trim().max(500).optional(),
    })
    .refine((data) => Object.keys(data).length > 0, {
      message: 'Provide at least one field to update',
    }),
});

export const listSubscriptionsQuerySchema = z.object({
  query: z.object({
    search: z.string().trim().max(80).optional(),
    status: z.enum([...SUBSCRIPTION_STATUSES, 'all']).optional(),
    category: z.enum([...SUBSCRIPTION_CATEGORIES, 'all']).optional(),
    billingCycle: z.enum([...BILLING_CYCLES, 'all']).optional(),
    sort: z
      .enum(['renewal_asc', 'renewal_desc', 'amount_desc', 'amount_asc', 'name_asc', 'created_desc'])
      .optional()
      .default('renewal_asc'),
    page: z.coerce.number().int().min(1).optional().default(1),
    limit: z.coerce.number().int().min(1).max(100).optional().default(50),
  }),
});
