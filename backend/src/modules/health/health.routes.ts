import { Router } from 'express';
import { prisma } from '../../lib/prisma.js';

export const healthRouter = Router();

/** Liveness plus a database round trip, for local checks and load balancers. */
healthRouter.get('/', async (_req, res) => {
  const startedAt = Date.now();
  try {
    await prisma.$queryRaw`SELECT 1`;
    res.json({ data: { status: 'ok', database: 'ok', latencyMs: Date.now() - startedAt } });
  } catch {
    res.status(503).json({ data: { status: 'degraded', database: 'unreachable' } });
  }
});
