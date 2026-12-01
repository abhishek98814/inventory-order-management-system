const { z } = require('zod');

const placeOrderSchema = z.object({
  items: z
    .array(
      z.object({
        productId: z.number().int().min(1).max(2147483647),
        quantity: z.number().int().min(1).max(1000),
      })
    )
    .min(1, 'Order must contain at least one item')
    .max(50),
});

const updateStatusSchema = z.object({
  status: z.enum(['confirmed', 'shipped']),
});

module.exports = { placeOrderSchema, updateStatusSchema };