import { describe, it, expect } from 'vitest';
import { createPriceReportSchema, registerSchema, loginSchema } from '@marketlens/shared';

describe('Frontend Form Validation Contracts', () => {
  describe('Price Report Submission Form Validation', () => {
    it('accepts a valid price report submission', () => {
      const validData = {
        productId: 'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11',
        marketId: 'b0eebc99-9c0b-4ef8-bb6d-6bb9bd380a22',
        originalPrice: 50.0,
        originalUnitId: 'c0eebc99-9c0b-4ef8-bb6d-6bb9bd380a33',
        quantity: 1.0,
        observationDate: new Date().toISOString(),
        notes: 'Observed at central stall',
      };

      const result = createPriceReportSchema.safeParse(validData);
      expect(result.success).toBe(true);
    });

    it('rejects non-positive price values', () => {
      const invalidData = {
        productId: 'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11',
        marketId: 'b0eebc99-9c0b-4ef8-bb6d-6bb9bd380a22',
        originalPrice: -10.0,
        originalUnitId: 'c0eebc99-9c0b-4ef8-bb6d-6bb9bd380a33',
        quantity: 1.0,
        observationDate: new Date().toISOString(),
      };

      const result = createPriceReportSchema.safeParse(invalidData);
      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.issues[0].message).toContain('greater than zero');
      }
    });

    it('rejects future observation dates', () => {
      const futureDate = new Date(Date.now() + 2 * 24 * 60 * 60 * 1000).toISOString();
      const invalidData = {
        productId: 'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11',
        marketId: 'b0eebc99-9c0b-4ef8-bb6d-6bb9bd380a22',
        originalPrice: 50.0,
        originalUnitId: 'c0eebc99-9c0b-4ef8-bb6d-6bb9bd380a33',
        quantity: 1.0,
        observationDate: futureDate,
      };

      const result = createPriceReportSchema.safeParse(invalidData);
      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.issues[0].message).toContain('cannot be in the future');
      }
    });

    it('rejects dates older than 90 days', () => {
      const veryOldDate = new Date(Date.now() - 100 * 24 * 60 * 60 * 1000).toISOString();
      const invalidData = {
        productId: 'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11',
        marketId: 'b0eebc99-9c0b-4ef8-bb6d-6bb9bd380a22',
        originalPrice: 50.0,
        originalUnitId: 'c0eebc99-9c0b-4ef8-bb6d-6bb9bd380a33',
        quantity: 1.0,
        observationDate: veryOldDate,
      };

      const result = createPriceReportSchema.safeParse(invalidData);
      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.issues[0].message).toContain('cannot be older than 90 days');
      }
    });
  });

  describe('Authentication Form Validation', () => {
    it('validates minimum password length of 8 characters for registration', () => {
      const shortPass = {
        displayName: 'Abebe',
        email: 'abebe@example.com',
        password: '123',
      };
      const result = registerSchema.safeParse(shortPass);
      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.issues[0].message).toContain('at least 8 characters');
      }
    });

    it('validates invalid email formats', () => {
      const invalidEmail = {
        email: 'not-an-email',
        password: 'password123',
      };
      const result = loginSchema.safeParse(invalidEmail);
      expect(result.success).toBe(false);
    });
  });
});
