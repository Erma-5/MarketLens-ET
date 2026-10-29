import { z } from 'zod';
import { ReportStatus, UserRole } from '../types/index.js';

export const registerSchema = z.object({
  displayName: z
    .string()
    .min(2, 'Name must be at least 2 characters long')
    .max(50, 'Name must not exceed 50 characters')
    .trim(),
  email: z
    .string()
    .email('Invalid email address')
    .max(100, 'Email must not exceed 100 characters')
    .toLowerCase()
    .trim(),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters long')
    .max(128, 'Password must not exceed 128 characters'),
});

export type RegisterInput = z.infer<typeof registerSchema>;

export const loginSchema = z.object({
  email: z.string().email('Invalid email address').toLowerCase().trim(),
  password: z.string().min(1, 'Password is required'),
});

export type LoginInput = z.infer<typeof loginSchema>;

export const createPriceReportSchema = z.object({
  productId: z.string().uuid('Valid product ID is required'),
  marketId: z.string().uuid('Valid market ID is required'),
  originalPrice: z
    .number({ invalid_type_error: 'Price must be a valid number' })
    .positive('Price must be greater than zero')
    .max(1000000, 'Price exceeds maximum permissible limit'),
  originalUnitId: z.string().uuid('Valid measurement unit ID is required'),
  quantity: z
    .number({ invalid_type_error: 'Quantity must be a valid number' })
    .positive('Quantity must be greater than zero')
    .default(1),
  observationDate: z
    .string()
    .refine((val) => !isNaN(Date.parse(val)), 'Observation date must be a valid ISO date')
    .refine((val) => {
      const date = new Date(val);
      const now = new Date();
      // Allow slight clock drift of 1 hour
      return date.getTime() <= now.getTime() + 60 * 60 * 1000;
    }, 'Observation date cannot be in the future')
    .refine((val) => {
      const date = new Date(val);
      const ninetyDaysAgo = new Date(Date.now() - 90 * 24 * 60 * 60 * 1000);
      return date.getTime() >= ninetyDaysAgo.getTime();
    }, 'Observation date cannot be older than 90 days'),
  notes: z
    .string()
    .max(500, 'Notes must not exceed 500 characters')
    .optional()
    .nullable(),
});

export type CreatePriceReportInput = z.infer<typeof createPriceReportSchema>;

export const updatePriceReportSchema = createPriceReportSchema.partial();
export type UpdatePriceReportInput = z.infer<typeof updatePriceReportSchema>;

export const moderatePriceReportSchema = z.object({
  status: z.enum([ReportStatus.APPROVED, ReportStatus.REJECTED, ReportStatus.NEEDS_CORRECTION], {
    errorMap: () => ({ message: 'Status must be APPROVED, REJECTED, or NEEDS_CORRECTION' }),
  }),
  moderationReason: z
    .string()
    .max(300, 'Moderation reason cannot exceed 300 characters')
    .optional()
    .nullable(),
}).refine(
  (data) => {
    if (data.status === ReportStatus.REJECTED || data.status === ReportStatus.NEEDS_CORRECTION) {
      return !!data.moderationReason && data.moderationReason.trim().length > 0;
    }
    return true;
  },
  {
    message: 'A moderation reason is required when rejecting or requesting correction',
    path: ['moderationReason'],
  }
);

export type ModeratePriceReportInput = z.infer<typeof moderatePriceReportSchema>;
