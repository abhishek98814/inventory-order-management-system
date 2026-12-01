const { z } = require('zod');

const ROLES = ['admin', 'wholesaler', 'customer'];

const createUserSchema = z.object({
  name: z.string().trim().min(2).max(100),
  email: z.string().trim().toLowerCase().email().max(255),
  password: z.string().min(8).max(72),
  role: z.enum(ROLES),
});

const updateRoleSchema = z.object({
  role: z.enum(ROLES),
});

module.exports = { createUserSchema, updateRoleSchema, ROLES };
