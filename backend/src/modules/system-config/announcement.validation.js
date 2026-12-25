import { z } from 'zod';

export const ANNOUNCEMENT_MAX_LENGTH = 120;

export const updateAnnouncementSchema = z.object({
  enabled: z.boolean(),
  text: z.string().trim().max(ANNOUNCEMENT_MAX_LENGTH),
}).strict().refine((value) => !value.enabled || value.text.length > 0, {
  path: ['text'],
  message: 'Announcement text is required when the announcement is enabled.',
});
