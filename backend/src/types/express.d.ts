import 'express';

declare global {
  namespace Express {
    interface Request {
      /** Set by the auth middleware once the session cookie is verified. */
      user?: { id: string; email: string };
    }
  }
}

export {};
