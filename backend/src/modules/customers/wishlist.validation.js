import { z } from 'zod';

// Used for both the POST body and the DELETE route parameter.
export const wishlistProductSchema = z.object({ productId: z.uuid() }).strict();

export const wishlistQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(20),
}).strict();
