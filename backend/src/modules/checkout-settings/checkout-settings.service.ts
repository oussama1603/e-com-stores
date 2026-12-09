/**
 * The owner's "Shipping & payments" settings: shipping methods, which payment
 * methods checkout offers, and per-wilaya delivery prices (DZD stores).
 */
import {
  ALGERIA_WILAYAS,
  DEFAULT_WILAYA_PRICES,
  parseStoreSettings,
  storeSettingsSchema,
  usesWilayaDelivery,
  type PaymentSettingsInput,
  type ShippingMethod,
  type ShippingMethodInput,
  type StoreSettings,
  type WilayaPricesInput,
  type WilayaRateOverrides,
} from '@multistore/shared';
import type { Prisma, Store } from '../../generated/prisma/client.js';
import { prisma } from '../../lib/prisma.js';
import { getStripe } from '../../lib/stripe.js';
import { HttpError } from '../../utils/http-error.js';

/** Most shipping methods one store can have. */
const MAX_SHIPPING_METHODS = 20;

type MethodRow = Prisma.ShippingMethodGetPayload<object>;

function toMethod(row: MethodRow): ShippingMethod {
  return {
    id: row.id,
    name: row.name,
    description: row.description,
    price: Number(row.price.toString()),
    minDays: row.minDays,
    maxDays: row.maxDays,
    isActive: row.isActive,
    position: row.position,
  };
}

export async function listMethods(storeId: string): Promise<ShippingMethod[]> {
  const rows = await prisma.shippingMethod.findMany({
    where: { storeId },
    orderBy: [{ position: 'asc' }, { createdAt: 'asc' }],
  });
  return rows.map(toMethod);
}

export async function createMethod(
  storeId: string,
  input: ShippingMethodInput,
): Promise<ShippingMethod> {
  const count = await prisma.shippingMethod.count({ where: { storeId } });
  if (count >= MAX_SHIPPING_METHODS) {
    throw HttpError.conflict(`A store can have up to ${MAX_SHIPPING_METHODS} shipping methods`);
  }
  const last = await prisma.shippingMethod.findFirst({
    where: { storeId },
    orderBy: { position: 'desc' },
    select: { position: true },
  });
  const row = await prisma.shippingMethod.create({
    data: {
      storeId,
      ...input,
      price: input.price.toFixed(2),
      position: (last?.position ?? -1) + 1,
    },
  });
  return toMethod(row);
}

async function findMethod(storeId: string, methodId: string) {
  const row = await prisma.shippingMethod.findFirst({ where: { id: methodId, storeId } });
  if (!row) throw HttpError.notFound('Shipping method not found');
  return row;
}

export async function updateMethod(
  storeId: string,
  methodId: string,
  input: ShippingMethodInput,
): Promise<ShippingMethod> {
  await findMethod(storeId, methodId);
  const row = await prisma.shippingMethod.update({
    where: { id: methodId },
    data: { ...input, price: input.price.toFixed(2) },
  });
  return toMethod(row);
}

/** Past orders keep a copy of the method's name and price, so deleting is always safe. */
export async function deleteMethod(storeId: string, methodId: string): Promise<void> {
  await findMethod(storeId, methodId);
  await prisma.shippingMethod.delete({ where: { id: methodId } });
}

/** Saves a new order; the ids must be exactly the store's methods. */
export async function reorderMethods(storeId: string, ids: string[]): Promise<ShippingMethod[]> {
  const existing = await prisma.shippingMethod.findMany({
    where: { storeId },
    select: { id: true },
  });
  const known = new Set(existing.map((m) => m.id));
  if (
    ids.length !== known.size ||
    new Set(ids).size !== ids.length ||
    ids.some((id) => !known.has(id))
  ) {
    throw HttpError.badRequest('Send every shipping method of the store exactly once');
  }
  await prisma.$transaction(
    ids.map((id, position) => prisma.shippingMethod.update({ where: { id }, data: { position } })),
  );
  return listMethods(storeId);
}

async function saveSettings(store: Store, change: (s: StoreSettings) => StoreSettings) {
  const current = parseStoreSettings(store.settings, store.language, store.name);
  const next = storeSettingsSchema.parse(change(current));
  await prisma.store.update({ where: { id: store.id }, data: { settings: next } });
  return next;
}

export async function updatePayments(
  store: Store,
  input: PaymentSettingsInput,
): Promise<StoreSettings['payments']> {
  if (input.stripe && !getStripe()) {
    throw HttpError.badRequest('Card payments are not set up on this server', {
      stripe: ['Add STRIPE_SECRET_KEY to the API settings to turn this on'],
    });
  }
  const next = await saveSettings(store, (s) => ({ ...s, payments: input }));
  return next.payments;
}

/** Keeps only prices that differ from the zone defaults, so later default changes still apply. */
export async function updateWilayaPrices(
  store: Store,
  input: WilayaPricesInput,
): Promise<WilayaRateOverrides> {
  if (!usesWilayaDelivery(store.currency)) {
    throw HttpError.badRequest('Only stores that sell in Algerian dinars deliver per wilaya');
  }
  const overrides: WilayaRateOverrides = {};
  for (const rate of input.rates) {
    const wilaya = ALGERIA_WILAYAS.find((w) => w.code === rate.code)!;
    const fallback = DEFAULT_WILAYA_PRICES[wilaya.zone];
    if (rate.home !== fallback.home || rate.office !== fallback.office) {
      overrides[String(rate.code)] = { home: rate.home, office: rate.office };
    }
  }
  const next = await saveSettings(store, (s) => ({ ...s, wilayaDelivery: overrides }));
  return next.wilayaDelivery;
}
