import type { RequestHandler } from 'express';
import type { z } from 'zod';

/**
 * Validates and replaces `req.body` with the parsed value. A failure throws a
 * ZodError, which the error handler turns into a 400 with per-field messages.
 *
 * Query strings and route params are parsed in controllers with `schema.parse(req.query)`,
 * because Express 5 makes `req.query` read-only and this keeps the parsed types.
 */
export function validateBody<S extends z.ZodType>(schema: S): RequestHandler {
  return (req, _res, next) => {
    req.body = schema.parse(req.body ?? {});
    next();
  };
}
