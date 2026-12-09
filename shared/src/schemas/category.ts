import { z } from 'zod';

export const categoryInputSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, { error: 'Category name is required' })
    .max(60, { error: 'Category name must be at most 60 characters' }),
});
export type CategoryInput = z.infer<typeof categoryInputSchema>;
