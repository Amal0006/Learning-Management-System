import { z } from 'zod';

export const adminCreateUserSchema = z.object({
  name: z.string().trim().min(2).max(100),
  email: z.string().trim().email().toLowerCase(),
  password: z.string().min(8).max(128),
  role: z.enum(['admin', 'instructor', 'student']),
  status: z.enum(['active', 'inactive', 'suspended']).optional(),
  department: z.string().max(100).optional(),
  bio: z.string().max(1000).optional(),
  expertise: z.array(z.string().trim()).optional(),
});

export const adminUpdateUserSchema = z.object({
  name: z.string().trim().min(2).max(100).optional(),
  role: z.enum(['admin', 'instructor', 'student']).optional(),
  status: z.enum(['active', 'inactive', 'suspended']).optional(),
  department: z.string().max(100).optional(),
  bio: z.string().max(1000).optional(),
  phone: z.string().max(30).optional(),
  expertise: z.array(z.string().trim()).optional(),
});
