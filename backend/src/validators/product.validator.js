const { z } = require('zod');

// True if n has at most 2 decimal places (tolerates floating-point error)
const hasMaxTwoDecimals = (n) => Math.abs(n * 100 - Math.round(n * 100)) < 1e-6;

const createProductSchema = z.object({
  name: z.string().trim().min(2).max(150),
  sku: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^[A-Z0-9-]+$/, 'SKU may only contain letters, numbers and hyphens')
    .max(50),
  description: z.string().trim().max(2000).optional(),
  price: z
    .number()
    .min(0)
    .max(99999999)
    .refine(hasMaxTwoDecimals, 'price may have at most 2 decimal places'),
  stockQuantity: z.number().int().min(0).max(1000000),
});

// Editing a product never touches stock. Stock changes go through the stock endpoint.
const updateProductSchema = createProductSchema.omit({ stockQuantity: true });

// Stock is changed by a DELTA (+10 or -3), not set to an absolute number
const stockAdjustSchema = z.object({
  change: z
    .number()
    .int()
    .min(-1000000)
    .max(1000000)
    .refine((n) => n !== 0, 'change must not be zero'),
});

// Admin only: put a product back on sale or take it off
const setActiveSchema = z.object({ isActive: z.boolean() });

module.exports = {
  createProductSchema,
  updateProductSchema,
  stockAdjustSchema,
  setActiveSchema,
};