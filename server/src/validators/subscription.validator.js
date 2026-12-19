import { z } from 'zod';
import {
  BILLING_CYCLES,
  SUBSCRIPTION_CATEGORIES,
  SUBSCRIPTION_STATUSES,
} from '../models/Subscription.js';

const isoDateString = z
  .string()
  .min(1, 'Next renewal date is required')
  .refine((val) => !Number.isNaN(new Date(val).getTime()), {
    message: 'Next renewal date must be a valid date',
  });

const objectIdString = z
  .string()
  .regex(/^[0-9a-fA-F]{24}$/, 'Invalid subscription ID format');

export const createSubscriptionSchema = z.object({
  body: z.object({
    name: z.string().trim().min(1, 'Subscription name is required').max(100),
    amount: z.coerce.number().positive('Amount must be greater than 0'),
    billingCycle: z.enum(BILLING_CYCLES),
    category: z.enum(SUBSCRIPTION_CATEGORIES),
    nextRenewalDate: isoDateString,
    status: z.enum(SUBSCRIPTION_STATUSES).default('active'),
    notes: z.string().trim().max(400).optional().default(''),
  }),
});

export const updateSubscriptionSchema = z.object({
  params: z.object({
    id: objectIdString,
  }),
  body: z
    .object({
      name: z.string().trim().min(1).max(100).optional(),
      amount: z.coerce.number().positive('Amount must be greater than 0').optional(),
      billingCycle: z.enum(BILLING_CYCLES).optional(),
      category: z.enum(SUBSCRIPTION_CATEGORIES).optional(),
      nextRenewalDate: isoDateString.optional(),
      status: z.enum(SUBSCRIPTION_STATUSES).optional(),
      notes: z.string().trim().max(400).optional(),
    })
    .refine((data) => Object.keys(data).length > 0, {
      message: 'At least one field must be provided for update',
    }),
});

export const subscriptionIdParamSchema = z.object({
  params: z.object({
    id: objectIdString,
  }),
});

export const listSubscriptionsSchema = z.object({
  query: z.object({
    status: z.enum([...SUBSCRIPTION_STATUSES, 'all']).optional(),
    category: z.enum([...SUBSCRIPTION_CATEGORIES, 'all']).optional(),
    search: z.string().trim().max(100).optional(),
    sort: z
      .enum([
        'nextRenewalDate',
        '-nextRenewalDate',
        'amount',
        '-amount',
        'name',
        '-name',
        '-createdAt',
      ])
      .optional()
      .default('nextRenewalDate'),
    page: z.coerce.number().int().min(1).optional().default(1),
    limit: z.coerce.number().int().min(1).max(100).optional().default(50),
  }),
});
