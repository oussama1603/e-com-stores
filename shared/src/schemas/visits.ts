/**
 * Shop visits sent by the storefront for the visitor analytics. Nothing that
 * identifies the visitor is sent: the server derives an anonymous daily id.
 */
import { z } from 'zod';

export const visitSchema = z.object({
  /** "view" for a page opened, "ping" every few seconds while the page stays open. */
  kind: z.enum(['view', 'ping']).default('view'),
  /** Path inside the shop, without the store prefix or query: "/products/basic-t-shirt". */
  path: z.string().trim().min(1).max(300).startsWith('/'),
  /** The page the visitor came from (another site), when the browser tells. */
  referrer: z.string().trim().max(500).optional(),
  /** The page's query string, read only for utm_source and ad click ids. */
  search: z.string().trim().max(1000).optional(),
});
export type VisitInput = z.infer<typeof visitSchema>;
