import { z } from 'zod';

export const updateAdminProfileSchema = z.object({
  fullName: z.string()
    .trim()
    .min(1, 'Full name is required.')
    .max(100, 'Full name must not exceed 100 characters.'),
}).strict();
