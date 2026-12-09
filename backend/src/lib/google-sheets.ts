/**
 * Minimal Google Sheets client for writing orders, authenticated as the
 * platform's service account. Store owners share their sheet with the service
 * account's email; nothing else of theirs is accessible.
 */
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { JWT } from 'google-auth-library';
import { env } from '../config/env.js';
import { logger } from './logger.js';

const API = 'https://sheets.googleapis.com/v4/spreadsheets';

interface Account {
  client: JWT;
  email: string;
}

let account: Account | null | undefined;

/** The service account from GOOGLE_SERVICE_ACCOUNT_KEY_FILE, or null when it is not set up. */
export function getSheetsAccount(): Account | null {
  if (account !== undefined) return account;
  account = null;
  const file = env.GOOGLE_SERVICE_ACCOUNT_KEY_FILE;
  if (!file) return account;
  try {
    const key = JSON.parse(readFileSync(path.resolve(file), 'utf8')) as {
      client_email?: string;
      private_key?: string;
    };
    if (!key.client_email || !key.private_key) {
      throw new Error('The file has no client_email or private_key');
    }
    account = {
      email: key.client_email,
      client: new JWT({
        email: key.client_email,
        key: key.private_key,
        scopes: ['https://www.googleapis.com/auth/spreadsheets'],
      }),
    };
  } catch (err) {
    logger.error(
      { err, file },
      'Could not read GOOGLE_SERVICE_ACCOUNT_KEY_FILE; Google Sheets is off',
    );
  }
  return account;
}

/** A problem the store owner can fix (sharing, a wrong link, a deleted tab). */
export class SheetError extends Error {
  constructor(
    message: string,
    readonly reason: 'not_configured' | 'no_access' | 'not_found' | 'missing_tab' | 'other',
  ) {
    super(message);
  }
}

async function call<T>(method: 'GET' | 'POST' | 'PUT', url: string, data?: unknown): Promise<T> {
  const acc = getSheetsAccount();
  if (!acc) throw new SheetError('Google Sheets is not set up on this server', 'not_configured');
  try {
    const res = await acc.client.request<T>({ method, url, data, timeout: 20_000, retry: true });
    return res.data;
  } catch (err) {
    const status = (err as { response?: { status?: number } }).response?.status;
    const detail =
      (err as { response?: { data?: { error?: { message?: string } } } }).response?.data?.error
        ?.message ?? '';
    // OAuth token errors ({ error: "invalid_grant" }): the key itself is refused.
    const oauthError = (err as { response?: { data?: { error?: unknown } } }).response?.data?.error;
    if (typeof oauthError === 'string') {
      logger.error({ status, oauthError }, 'Google refused the service account key');
      throw new SheetError(
        'Google refused the server key for Google Sheets. The platform admin should check GOOGLE_SERVICE_ACCOUNT_KEY_FILE.',
        'not_configured',
      );
    }
    if (status === 403) {
      throw new SheetError(
        `The sheet is not shared with ${acc.email}. Open it in Google Sheets, click Share and add this address as an Editor.`,
        'no_access',
      );
    }
    if (status === 404) {
      throw new SheetError('This Google Sheet was not found. Check the link.', 'not_found');
    }
    if (status === 400 && /Unable to parse range/i.test(detail)) {
      throw new SheetError('The orders tab was removed from the sheet.', 'missing_tab');
    }
    logger.warn({ status, detail }, 'Google Sheets request failed');
    throw new SheetError('Google Sheets did not answer. Try again in a moment.', 'other');
  }
}

/** A1 range of a whole tab, quoted so any title works. */
const tabRange = (tab: string, cells = 'A1') =>
  encodeURIComponent(`'${tab.replace(/'/g, "''")}'!${cells}`);

/**
 * Makes sure the spreadsheet has the orders tab with its header row, and that
 * the service account can write to it. Returns the spreadsheet's title.
 */
export async function prepareOrderTab(
  spreadsheetId: string,
  tab: string,
  header: string[],
): Promise<{ title: string }> {
  const meta = await call<{
    properties: { title: string };
    sheets?: { properties: { title: string } }[];
  }>('GET', `${API}/${spreadsheetId}?fields=properties.title,sheets.properties.title`);

  if (!meta.sheets?.some((s) => s.properties.title === tab)) {
    await call('POST', `${API}/${spreadsheetId}:batchUpdate`, {
      requests: [
        { addSheet: { properties: { title: tab, gridProperties: { frozenRowCount: 1 } } } },
      ],
    });
  }
  // Writing the header also proves the sheet is shared with edit rights.
  await call('PUT', `${API}/${spreadsheetId}/values/${tabRange(tab)}?valueInputOption=RAW`, {
    values: [header],
  });
  return { title: meta.properties.title };
}

/**
 * Adds rows under the last one of the tab. RAW keeps values exactly as sent:
 * phone numbers keep their leading 0 and nothing is read as a formula.
 */
export async function appendRows(
  spreadsheetId: string,
  tab: string,
  rows: (string | number)[][],
): Promise<void> {
  await call(
    'POST',
    `${API}/${spreadsheetId}/values/${tabRange(tab)}:append?valueInputOption=RAW&insertDataOption=INSERT_ROWS`,
    { values: rows },
  );
}
