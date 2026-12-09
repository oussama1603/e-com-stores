import cookieParser from 'cookie-parser';
import cors from 'cors';
import express, { type Express } from 'express';
import helmet from 'helmet';
import { pinoHttp } from 'pino-http';
import { env } from './config/env.js';
import { logger } from './lib/logger.js';
import { errorHandler, notFoundHandler } from './middleware/error-handler.js';
import { handleWebhook } from './modules/payments/payments.service.js';
import { apiRouter } from './routes.js';

export function createApp(): Express {
  const app = express();

  app.disable('x-powered-by');
  // Behind the Next.js dev proxy or a load balancer, trust the first hop for client IPs.
  app.set('trust proxy', 1);

  app.use(
    helmet({
      // Uploaded images may be embedded by the storefront on another origin.
      crossOriginResourcePolicy: { policy: 'cross-origin' },
    }),
  );
  app.use(
    cors({
      origin: env.FRONTEND_URL,
      credentials: true,
    }),
  );
  app.use(
    pinoHttp({
      logger,
      autoLogging: { ignore: (req) => req.url?.startsWith(env.PUBLIC_UPLOAD_PATH) ?? false },
      customLogLevel: (_req, res, err) =>
        err || res.statusCode >= 500 ? 'error' : res.statusCode >= 400 ? 'warn' : 'info',
    }),
  );
  // Stripe signs the exact bytes it sends, so this route reads the raw body (before express.json).
  app.post(
    '/api/payments/stripe/webhook',
    express.raw({ type: 'application/json', limit: '1mb' }),
    async (req, res) => {
      await handleWebhook(req.body as Buffer, req.get('stripe-signature'));
      res.json({ received: true });
    },
  );

  app.use(express.json({ limit: '1mb' }));
  app.use(cookieParser());

  if (env.STORAGE_DRIVER === 'local') {
    app.use(
      env.PUBLIC_UPLOAD_PATH,
      express.static(env.uploadDirAbsolute, { maxAge: '7d', index: false, fallthrough: false }),
    );
  }

  app.use('/api', apiRouter);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
