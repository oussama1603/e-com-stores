/**
 * Copies a store's orders to the Google Sheet its owner connected. Cash on
 * delivery orders are sent when they are placed, card orders once paid. Orders
 * that could not be sent (Google down, sheet unshared) are retried by a sweep.
 */
import {
  getMessages,
  parseSpreadsheetId,
  type OrderSheetInfo,
  type SheetCapabilities,
} from '@multistore/shared';
import type { OrderSheet } from '../../generated/prisma/client.js';
import { env } from '../../config/env.js';
import {
  appendRows,
  getSheetsAccount,
  prepareOrderTab,
  SheetError,
} from '../../lib/google-sheets.js';
import { HttpError } from '../../utils/http-error.js';
import { logger } from '../../lib/logger.js';
import { prisma } from '../../lib/prisma.js';

const BATCH = 100;

export function getSheetCapabilities(): SheetCapabilities {
  const account = getSheetsAccount();
  return { available: account !== null, serviceAccountEmail: account?.email ?? null };
}

export function toOrderSheetInfo(row: OrderSheet): OrderSheetInfo {
  return {
    url: `https://docs.google.com/spreadsheets/d/${row.spreadsheetId}/edit`,
    title: row.title,
    tabTitle: row.tabTitle,
    connectedAt: row.connectedAt.toISOString(),
    lastError: row.lastError,
    lastErrorAt: row.lastErrorAt?.toISOString() ?? null,
  };
}

function header(language: string): string[] {
  const c = getMessages(language).orderSheet;
  return [
    c.order,
    c.date,
    c.name,
    c.phone,
    c.email,
    c.place,
    c.address,
    c.delivery,
    c.products,
    c.sku,
    c.quantity,
    c.subtotal,
    c.shipping,
    c.total,
    c.currency,
    c.payment,
  ];
}

/**
 * Checks the link, creates the orders tab with its header and confirms the
 * service account can write. Errors are reported on `field`.
 */
export async function prepareSheet(
  url: string,
  language: string,
  field: string,
): Promise<{ spreadsheetId: string; title: string; tabTitle: string }> {
  const spreadsheetId = parseSpreadsheetId(url);
  if (!spreadsheetId) {
    throw HttpError.badRequest('This is not a Google Sheets link', {
      [field]: ['Paste a Google Sheets link, like https://docs.google.com/spreadsheets/d/...'],
    });
  }
  const tabTitle = getMessages(language).orderSheet.tab;
  try {
    const { title } = await prepareOrderTab(spreadsheetId, tabTitle, header(language));
    return { spreadsheetId, title, tabTitle };
  } catch (err) {
    if (err instanceof SheetError) {
      throw HttpError.badRequest(err.message, { [field]: [err.message] });
    }
    throw err;
  }
}

/** Connects (or replaces) the store's sheet. Only orders placed from now on are sent. */
export async function connectStoreSheet(
  store: { id: string; language: string },
  url: string,
): Promise<OrderSheetInfo> {
  const sheet = await prepareSheet(url, store.language, 'url');
  const data = { ...sheet, connectedAt: new Date(), lastError: null, lastErrorAt: null };
  const row = await prisma.orderSheet.upsert({
    where: { storeId: store.id },
    create: { storeId: store.id, ...data },
    update: data,
  });
  return toOrderSheetInfo(row);
}

export async function disconnectStoreSheet(storeId: string): Promise<void> {
  await prisma.orderSheet.deleteMany({ where: { storeId } });
}

const dateFormat = new Intl.DateTimeFormat('en-CA', {
  timeZone: env.ORDER_SHEET_TIMEZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
});

type AddressJson = {
  wilaya?: string;
  line1?: string;
  line2?: string;
  city?: string;
  region?: string;
  postalCode?: string;
  country?: string;
};

/** Stores being written right now, so two exports never send the same order twice. */
const running = new Set<string>();

/** Sends the store's orders that are not in its sheet yet. Never throws. */
export async function exportStoreOrders(storeId: string): Promise<void> {
  if (running.has(storeId) || !getSheetsAccount()) return;
  running.add(storeId);
  try {
    const sheet = await prisma.orderSheet.findUnique({
      where: { storeId },
      include: { store: { select: { language: true } } },
    });
    if (!sheet) return;

    const orders = await prisma.order.findMany({
      where: {
        storeId,
        sheetExportedAt: null,
        createdAt: { gte: sheet.connectedAt },
        OR: [
          { paymentMethod: 'CASH_ON_DELIVERY' },
          { status: { in: ['PAID', 'SHIPPED', 'DELIVERED'] } },
        ],
      },
      include: { items: { orderBy: { id: 'asc' } } },
      orderBy: { orderNumber: 'asc' },
      take: BATCH,
    });
    if (orders.length === 0) return;

    const c = getMessages(sheet.store.language).orderSheet;
    const rows = orders.map((o) => {
      const a = (o.shippingAddress ?? {}) as AddressJson;
      return [
        `#${o.orderNumber}`,
        dateFormat.format(o.createdAt).replace(', ', ' '),
        o.customerName,
        o.customerPhone ?? '',
        o.customerEmail ?? '',
        a.wilaya ?? a.city ?? '',
        a.wilaya
          ? ''
          : [a.line1, a.line2, a.region, a.postalCode, a.country].filter(Boolean).join(', '),
        o.shippingMethodName ?? '',
        o.items
          .map(
            (i) => `${i.productName}${i.variantLabel ? ` (${i.variantLabel})` : ''} x${i.quantity}`,
          )
          .join('\n'),
        o.items.map((i) => i.sku ?? '-').join('\n'),
        o.items.reduce((sum, i) => sum + i.quantity, 0),
        Number(o.subtotal.toString()),
        Number(o.shippingCost.toString()),
        Number(o.total.toString()),
        o.currency,
        o.paymentMethod === 'CARD' ? c.cardPaid : c.cashOnDelivery,
      ];
    });

    try {
      await appendRows(sheet.spreadsheetId, sheet.tabTitle, rows);
    } catch (err) {
      if (!(err instanceof SheetError && err.reason === 'missing_tab')) throw err;
      // The owner deleted the tab: put it back and try once more.
      await prepareOrderTab(sheet.spreadsheetId, sheet.tabTitle, header(sheet.store.language));
      await appendRows(sheet.spreadsheetId, sheet.tabTitle, rows);
    }

    await prisma.$transaction([
      prisma.order.updateMany({
        where: { id: { in: orders.map((o) => o.id) } },
        data: { sheetExportedAt: new Date() },
      }),
      prisma.orderSheet.update({
        where: { id: sheet.id },
        data: { lastError: null, lastErrorAt: null },
      }),
    ]);
  } catch (err) {
    const message =
      err instanceof SheetError ? err.message : 'The orders could not be sent to Google Sheets.';
    if (!(err instanceof SheetError)) logger.error({ err, storeId }, 'Order sheet export failed');
    await prisma.orderSheet
      .updateMany({ where: { storeId }, data: { lastError: message, lastErrorAt: new Date() } })
      .catch(() => undefined);
  } finally {
    running.delete(storeId);
  }
}

/** Starts sending a store's new orders without waiting for Google. */
export function queueStoreExport(storeId: string): void {
  void exportStoreOrders(storeId);
}

/** Same as queueStoreExport, from an order id. */
export function queueOrderExport(orderId: string): void {
  void prisma.order
    .findUnique({ where: { id: orderId }, select: { storeId: true } })
    .then((order) => order && exportStoreOrders(order.storeId))
    .catch((err: unknown) => logger.error({ err, orderId }, 'Could not queue order export'));
}

/** Retries every connected store; run on an interval. */
export async function sweepOrderSheets(): Promise<void> {
  const sheets = await prisma.orderSheet.findMany({ select: { storeId: true } });
  for (const { storeId } of sheets) await exportStoreOrders(storeId);
}
