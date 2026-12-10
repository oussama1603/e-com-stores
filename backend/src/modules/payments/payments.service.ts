/**
 * Card payments through Stripe Checkout (test mode). A card order is placed
 * like any other (stock reserved, status PENDING), then the shopper pays on
 * Stripe's hosted page. The order becomes PAID when Stripe confirms it, by
 * webhook or when the order page checks the session. A payment page that
 * expires unpaid cancels the order and puts its stock back.
 *
 * Only order lines and totals are sent to Stripe, plus the shopper's email
 * when they gave one, so Stripe can send its receipt.
 */
import { returnStock } from '../../utils/stock.js';
import {
  getMessages,
  interpolate,
  parseStoreSettings,
  type PaymentCapabilities,
  type StorefrontAddressKind,
} from '@multistore/shared';
import { queueOrderExport } from '../order-sheets/order-sheets.service.js';
import type Stripe from 'stripe';
import { env } from '../../config/env.js';
import { type Prisma, type Store } from '../../generated/prisma/client.js';
import { logger } from '../../lib/logger.js';
import { prisma } from '../../lib/prisma.js';
import { getStripe, stripeLocale, toStripeAmount } from '../../lib/stripe.js';
import { HttpError } from '../../utils/http-error.js';

/** How long the Stripe payment page stays open (Stripe's minimum is 30 minutes). */
const CHECKOUT_LIFETIME_MS = 30 * 60 * 1000;

const toCents = (value: Prisma.Decimal) => Math.round(Number(value.toString()) * 100);

export function getPaymentCapabilities(): PaymentCapabilities {
  return { stripe: getStripe() !== null };
}

/** True when the store turned card payments on and this server has a Stripe key. */
export function isCardAvailable(store: Store): boolean {
  const settings = parseStoreSettings(store.settings, store.language, store.name);
  return settings.payments.stripe && getStripe() !== null;
}

/** The storefront address the shopper is using, as Stripe should send them back to it. */
function storefrontBase(store: Store, via: StorefrontAddressKind): string {
  const root = `${env.STOREFRONT_PROTOCOL}://`;
  if (via === 'domain' && store.customDomain) return `${root}${store.customDomain}`;
  return via === 'subdomain' || via === 'domain'
    ? `${root}${store.subdomain}.${env.STOREFRONT_ROOT_DOMAIN}`
    : `${root}${env.STOREFRONT_ROOT_DOMAIN}/store/${store.slug}`;
}

/**
 * Opens a Stripe Checkout Session for a card order that was just placed and
 * records it as a pending payment. Returns the payment page URL.
 */
export async function startCheckout(
  store: Store,
  orderId: string,
  via: StorefrontAddressKind,
): Promise<string> {
  const stripe = getStripe();
  if (!stripe) throw new HttpError(503, 'Card payments are not set up', 'PAYMENT_UNAVAILABLE');

  const order = await prisma.order.findUniqueOrThrow({
    where: { id: orderId },
    include: { items: { orderBy: { id: 'asc' } } },
  });
  const currency = order.currency.toLowerCase();
  const orderUrl = `${storefrontBase(store, via)}/orders/${order.accessToken}`;
  const expiresAt = new Date(Date.now() + CHECKOUT_LIFETIME_MS);
  const { checkout } = getMessages(store.language);

  const lineItems: Stripe.Checkout.SessionCreateParams.LineItem[] = order.items.map((item) => ({
    quantity: item.quantity,
    price_data: {
      currency,
      unit_amount: toStripeAmount(toCents(item.unitPrice), order.currency),
      product_data: {
        name: (item.variantLabel
          ? `${item.productName} (${item.variantLabel})`
          : item.productName
        ).slice(0, 250),
      },
    },
  }));
  const shippingCents = toCents(order.shippingCost);
  if (shippingCents > 0) {
    lineItems.push({
      quantity: 1,
      price_data: {
        currency,
        unit_amount: toStripeAmount(shippingCents, order.currency),
        product_data: {
          name: (order.shippingMethodName ?? getMessages(store.language).cart.shipping).slice(
            0,
            250,
          ),
        },
      },
    });
  }

  const session = await stripe.checkout.sessions.create(
    {
      mode: 'payment',
      line_items: lineItems,
      success_url: `${orderUrl}?payment=done`,
      cancel_url: `${orderUrl}?payment=cancelled`,
      expires_at: Math.floor(expiresAt.getTime() / 1000),
      locale: stripeLocale(store.language),
      client_reference_id: order.id,
      ...(order.customerEmail ? { customer_email: order.customerEmail } : {}),
      metadata: { orderId: order.id, storeId: store.id, orderNumber: String(order.orderNumber) },
      payment_intent_data: {
        description: interpolate(checkout.paymentDescription, {
          store: store.name,
          number: order.orderNumber,
        }),
        metadata: { orderId: order.id, storeId: store.id },
      },
    },
    // A retry of the same request never opens a second page for the order.
    { idempotencyKey: `checkout-${order.id}` },
  );
  if (!session.url) throw new Error('Stripe returned a Checkout Session without a URL');

  await prisma.payment.create({
    data: {
      orderId: order.id,
      amount: order.total,
      currency: order.currency,
      externalId: session.id,
      checkoutUrl: session.url,
      expiresAt: new Date(session.expires_at * 1000),
    },
  });
  return session.url;
}

/**
 * Cancels an unpaid card order and puts its stock back. The conditional
 * update makes this safe to run twice: only the first call restocks.
 */
export async function releaseUnpaidOrder(
  orderId: string,
  db: Prisma.TransactionClient,
): Promise<void> {
  const cancelled = await db.order.updateMany({
    where: { id: orderId, status: 'PENDING', paymentMethod: 'CARD' },
    data: { status: 'CANCELLED' },
  });
  if (cancelled.count === 0) return;
  const items = await db.orderItem.findMany({
    where: { orderId, productId: { not: null } },
    select: { productId: true, variantId: true, quantity: true, packContents: true },
  });
  await returnStock(db, items);
}

/** Records what a Checkout Session says: paid, expired, or still open (nothing to do). */
async function applySession(session: Stripe.Checkout.Session): Promise<void> {
  const payment = await prisma.payment.findUnique({ where: { externalId: session.id } });
  if (!payment) return;

  const paid =
    session.payment_status === 'paid' || session.payment_status === 'no_payment_required';
  if (paid) {
    const paymentRef =
      typeof session.payment_intent === 'string'
        ? session.payment_intent
        : (session.payment_intent?.id ?? null);
    await prisma.$transaction(async (tx) => {
      await tx.payment.update({
        where: { id: payment.id },
        data: { status: 'SUCCEEDED', paymentRef },
      });
      const updated = await tx.order.updateMany({
        where: { id: payment.orderId, status: 'PENDING' },
        data: { status: 'PAID' },
      });
      if (updated.count === 0) {
        // Paid after the order was cancelled (e.g. by the owner): keep the record, flag it.
        logger.warn(
          { orderId: payment.orderId, session: session.id },
          'Stripe payment received for an order that is no longer pending',
        );
      }
    });
    queueOrderExport(payment.orderId);
    return;
  }

  if (session.status === 'expired' && payment.status === 'PENDING') {
    await prisma.$transaction(async (tx) => {
      await tx.payment.update({ where: { id: payment.id }, data: { status: 'EXPIRED' } });
      await releaseUnpaidOrder(payment.orderId, tx);
    });
  }
}

/** Asks Stripe for the current state of an order's pending payments and records it. */
export async function syncOrderPayments(orderId: string): Promise<void> {
  const stripe = getStripe();
  if (!stripe) return;
  const pending = await prisma.payment.findMany({ where: { orderId, status: 'PENDING' } });
  for (const payment of pending) {
    try {
      await applySession(await stripe.checkout.sessions.retrieve(payment.externalId));
    } catch (err) {
      // The page still shows the last known state; the next check tries again.
      logger.warn({ err, paymentId: payment.id }, 'Could not check a Stripe payment');
    }
  }
}

/**
 * Settles payments whose page has expired, in case a webhook never arrived
 * (for example in development without the Stripe CLI). Runs on a timer.
 */
export async function sweepExpiredPayments(): Promise<void> {
  const stale = await prisma.payment.findMany({
    where: { status: 'PENDING', expiresAt: { lt: new Date(Date.now() - 60_000) } },
    select: { orderId: true },
    take: 50,
  });
  for (const { orderId } of stale) await syncOrderPayments(orderId);
}

/** The open payment page of a card order still waiting for payment, or null. */
export async function openCheckoutUrl(orderId: string): Promise<string | null> {
  const payment = await prisma.payment.findFirst({
    where: {
      orderId,
      status: 'PENDING',
      expiresAt: { gt: new Date(Date.now() + 60_000) },
      order: { status: 'PENDING' },
    },
    orderBy: { createdAt: 'desc' },
    select: { checkoutUrl: true },
  });
  return payment?.checkoutUrl ?? null;
}

const HANDLED_EVENTS = new Set<string>([
  'checkout.session.completed',
  'checkout.session.async_payment_succeeded',
  'checkout.session.async_payment_failed',
  'checkout.session.expired',
]);

/** Verifies and handles a Stripe webhook call. */
export async function handleWebhook(rawBody: Buffer, signature: string | undefined): Promise<void> {
  const stripe = getStripe();
  if (!stripe || !env.STRIPE_WEBHOOK_SECRET) {
    throw new HttpError(503, 'Stripe webhooks are not set up', 'PAYMENT_UNAVAILABLE');
  }
  if (!signature) throw HttpError.badRequest('Missing Stripe signature');

  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(rawBody, signature, env.STRIPE_WEBHOOK_SECRET);
  } catch {
    throw HttpError.badRequest('Invalid Stripe signature');
  }
  if (!HANDLED_EVENTS.has(event.type)) return;

  const session = event.data.object as Stripe.Checkout.Session;
  if (event.type === 'checkout.session.async_payment_failed') {
    await prisma.$transaction(async (tx) => {
      const payment = await tx.payment.findUnique({ where: { externalId: session.id } });
      if (!payment || payment.status !== 'PENDING') return;
      await tx.payment.update({ where: { id: payment.id }, data: { status: 'FAILED' } });
      await releaseUnpaidOrder(payment.orderId, tx);
    });
    return;
  }
  await applySession(session);
}
