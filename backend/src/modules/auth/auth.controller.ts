import type { LoginInput, RegisterInput } from '@multistore/shared';
import type { Request, Response } from 'express';
import { currentUser } from '../../middleware/auth.js';
import { clearSessionCookie, setSessionCookie } from '../../lib/session-cookie.js';
import * as authService from './auth.service.js';

export async function register(req: Request, res: Response): Promise<void> {
  const { user, token } = await authService.register(req.body as RegisterInput);
  setSessionCookie(res, token);
  res.status(201).json({ data: user });
}

export async function login(req: Request, res: Response): Promise<void> {
  const { user, token } = await authService.login(req.body as LoginInput);
  setSessionCookie(res, token);
  res.json({ data: user });
}

export function logout(_req: Request, res: Response): void {
  clearSessionCookie(res);
  res.status(204).end();
}

export async function me(req: Request, res: Response): Promise<void> {
  const user = await authService.getUserById(currentUser(req).id);
  res.json({ data: user });
}
