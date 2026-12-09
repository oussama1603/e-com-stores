import { loginSchema, registerSchema } from '@multistore/shared';
import { Router } from 'express';
import { requireAuth } from '../../middleware/auth.js';
import { authRateLimit } from '../../middleware/rate-limit.js';
import { validateBody } from '../../middleware/validate.js';
import * as controller from './auth.controller.js';

export const authRouter = Router();

authRouter.post('/register', authRateLimit, validateBody(registerSchema), controller.register);
authRouter.post('/login', authRateLimit, validateBody(loginSchema), controller.login);
authRouter.post('/logout', controller.logout);
authRouter.get('/me', requireAuth, controller.me);
