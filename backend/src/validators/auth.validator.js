const { z } = require('zod');

const registerSchema = z.object({
  name: z.string().trim().min(2).max(100),
  email: z.string().trim().toLowerCase().email().max(255),
  password: z.string().min(8).max(72),
  // 'wholesaler' is an application: the account stays pending until an admin approves it.
  // Any other field, such as "role", is stripped by Zod.
  accountType: z.enum(['customer', 'wholesaler']).default('customer'),
});

const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email(),
  password: z.string().min(1),
});

module.exports = { registerSchema, loginSchema };