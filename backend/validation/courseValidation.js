import { z } from 'zod';

export const createCourseSchema = z.object({
  title: z.string().trim().min(3, 'Title must be at least 3 characters').max(160),
  subtitle: z.string().trim().max(240).optional(),
  description: z.string().min(10, 'Description must be at least 10 characters').max(5000),
  category: z.string().min(1, 'Category is required'),
  instructor: z.string().optional(),
  difficulty: z.enum(['beginner', 'intermediate', 'advanced']).optional(),
  durationHours: z.coerce.number().min(0).max(1000).optional(),
  objectives: z.array(z.string().trim().min(1)).optional(),
  prerequisites: z.array(z.string().trim().min(1)).optional(),
  status: z.enum(['draft', 'published']).optional(),
  certificateEnabled: z.boolean().optional(),
});

export const updateCourseSchema = createCourseSchema.partial();
