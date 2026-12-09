import { Router } from 'express';
import { authRouter } from './modules/auth/auth.routes.js';
import { healthRouter } from './modules/health/health.routes.js';
import { storefrontRouter } from './modules/storefront/storefront.routes.js';
import { storesRouter } from './modules/stores/stores.routes.js';

/** All API routes, mounted under /api. Feature modules are added here stage by stage. */
export const apiRouter = Router();

apiRouter.use('/health', healthRouter);
apiRouter.use('/auth', authRouter);
apiRouter.use('/stores', storesRouter);
apiRouter.use('/storefront', storefrontRouter);
