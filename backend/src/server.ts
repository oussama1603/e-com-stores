import { mkdir } from 'node:fs/promises';
import { createApp } from './app.js';
import { env } from './config/env.js';
import { logger } from './lib/logger.js';
import { prisma } from './lib/prisma.js';
import { getSheetsAccount } from './lib/google-sheets.js';
import { getStripe } from './lib/stripe.js';
import { sweepOrderSheets } from './modules/order-sheets/order-sheets.service.js';
import { sweepExpiredPayments } from './modules/payments/payments.service.js';
import { sweepOldVisits } from './modules/visits/visits.service.js';

async function main(): Promise<void> {
  if (env.STORAGE_DRIVER === 'local') {
    await mkdir(env.uploadDirAbsolute, { recursive: true });
  }

  const app = createApp();
  const server = app.listen(env.PORT, () => {
    logger.info(`API listening on http://localhost:${env.PORT} (${env.NODE_ENV})`);
  });

  // Settles card payments whose Stripe page expired, also when no webhook is set up.
  const paymentSweep = getStripe()
    ? setInterval(() => {
        sweepExpiredPayments().catch((err: unknown) =>
          logger.error({ err }, 'Could not settle expired payments'),
        );
      }, 5 * 60_000)
    : null;
  paymentSweep?.unref();

  // Sends orders that could not reach Google Sheets when they were placed.
  const sheetSweep = getSheetsAccount()
    ? setInterval(() => {
        sweepOrderSheets().catch((err: unknown) =>
          logger.error({ err }, 'Could not send orders to Google Sheets'),
        );
      }, 2 * 60_000)
    : null;
  sheetSweep?.unref();

  // Deletes shop visits older than about 13 months, twice a day.
  const visitSweep = setInterval(() => {
    sweepOldVisits().catch((err: unknown) => logger.error({ err }, 'Could not delete old visits'));
  }, 12 * 3_600_000);
  visitSweep.unref();

  const shutdown = (signal: string) => {
    clearInterval(visitSweep);
    if (paymentSweep) clearInterval(paymentSweep);
    if (sheetSweep) clearInterval(sheetSweep);
    logger.info(`${signal} received, shutting down`);
    server.close(() => {
      prisma
        .$disconnect()
        .catch((err: unknown) => logger.error({ err }, 'Error while disconnecting Prisma'))
        .finally(() => process.exit(0));
    });
    // Force exit if open connections keep the server alive.
    setTimeout(() => process.exit(1), 10_000).unref();
  };

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
}

main().catch((err: unknown) => {
  logger.fatal({ err }, 'Failed to start server');
  process.exit(1);
});
