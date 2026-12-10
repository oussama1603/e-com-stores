import type { ApiErrorBody } from '@multistore/shared';
import { rateLimit } from 'express-rate-limit';
import { env } from '../config/env.js';

/** Limits sign-in and sign-up attempts per IP to slow down password guessing. */
export const authRateLimit = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: env.isProduction ? 10 : 100,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  skipSuccessfulRequests: true,
  handler: (_req, res) => {
    const body: ApiErrorBody = {
      error: {
        code: 'TOO_MANY_REQUESTS',
        message: 'Too many attempts. Please wait a few minutes and try again.',
      },
    };
    res.status(429).json(body);
  },
});

/** Limits order placement per IP, so a script cannot drain a store's stock with fake orders. */
export const orderRateLimit = rateLimit({
  windowMs: 10 * 60 * 1000,
  limit: env.isProduction ? 10 : 200,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  handler: (_req, res) => {
    const body: ApiErrorBody = {
      error: {
        code: 'TOO_MANY_REQUESTS',
        message: 'Too many orders from this connection. Please wait a few minutes.',
      },
    };
    res.status(429).json(body);
  },
});

/** Limits visit signals per IP: a shopper sends a few per minute, a script trying to inflate the numbers many. */
export const visitRateLimit = rateLimit({
  windowMs: 60 * 1000,
  limit: env.isProduction ? 60 : 1000,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  handler: (_req, res) => {
    res.status(429).end();
  },
});
