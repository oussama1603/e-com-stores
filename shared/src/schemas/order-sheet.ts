import { z } from 'zod';

/** The spreadsheet id in a Google Sheets link, or null if the text is not one. */
export function parseSpreadsheetId(url: string): string | null {
  const match = /docs\.google\.com\/spreadsheets\/(?:u\/\d+\/)?d\/([a-zA-Z0-9_-]{20,})/.exec(url);
  return match?.[1] ?? null;
}

export const spreadsheetUrlSchema = z
  .string()
  .trim()
  .min(1, { error: 'Paste the link of your Google Sheet' })
  .max(500, { error: 'This link is too long' })
  .refine((url) => parseSpreadsheetId(url) !== null, {
    error: 'Paste a Google Sheets link, like https://docs.google.com/spreadsheets/d/...',
  });

/** Connecting a store to a Google Sheet that receives its orders. */
export const orderSheetInputSchema = z.object({ url: spreadsheetUrlSchema });
export type OrderSheetInput = z.infer<typeof orderSheetInputSchema>;
