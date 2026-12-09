import 'dotenv/config';
import path from 'node:path';
import { z } from 'zod';

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().min(1).max(65535).default(4000),
  DATABASE_URL: z.string().min(1, { error: 'DATABASE_URL is required' }),
  JWT_SECRET: z.string().min(32, { error: 'JWT_SECRET must be at least 32 characters' }),
  JWT_EXPIRES_IN: z
    .string()
    .regex(/^\d+[smhd]$/, { error: 'JWT_EXPIRES_IN must look like 15m, 12h or 7d' })
    .default('7d'),
  COOKIE_NAME: z.string().min(1).default('ms_session'),
  /** How long a storefront customer stays signed in. */
  CUSTOMER_SESSION_EXPIRES_IN: z
    .string()
    .regex(/^\d+[smhd]$/, { error: 'CUSTOMER_SESSION_EXPIRES_IN must look like 12h or 30d' })
    .default('30d'),
  FRONTEND_URL: z.url().default('http://localhost:3000'),
  STORAGE_DRIVER: z.enum(['local', 's3']).default('local'),
  UPLOAD_DIR: z.string().min(1).default('uploads'),
  PUBLIC_UPLOAD_PATH: z.string().startsWith('/').default('/uploads'),
  MAX_UPLOAD_MB: z.coerce.number().positive().max(50).default(5),
  LOW_STOCK_THRESHOLD: z.coerce.number().int().min(0).default(5),
  // AI design from a reference. All optional: without them the store uses its default template.
  AI_PROVIDER: z.enum(['gemini', 'claude']).default('gemini'),
  GEMINI_API_KEY: z
    .string()
    .trim()
    .optional()
    .transform((v) => v || undefined),
  GEMINI_MODEL: z.string().trim().min(1).default('gemini-3.8-flash'),
  /** Tried once when GEMINI_MODEL is busy. Empty turns the fallback off. */
  GEMINI_FALLBACK_MODEL: z.string().trim().default('gemini-3.5-flash-lite'),
  ANTHROPIC_API_KEY: z
    .string()
    .trim()
    .optional()
    .transform((v) => v || undefined),
  FIGMA_ACCESS_TOKEN: z
    .string()
    .trim()
    .optional()
    .transform((v) => v || undefined),
  /** Set to false to turn off website screenshots (they need Playwright's Chromium). */
  WEBSITE_SCREENSHOTS: z
    .enum(['true', 'false'])
    .default('true')
    .transform((v) => v === 'true'),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  const issues = parsed.error.issues.map((i) => `  - ${i.path.join('.')}: ${i.message}`).join('\n');
  // The logger depends on env, so write directly to stderr here.
  process.stderr.write(`Invalid environment configuration:\n${issues}\n`);
  process.exit(1);
}

export const env = {
  ...parsed.data,
  isProduction: parsed.data.NODE_ENV === 'production',
  /** Absolute path of the local upload directory. */
  uploadDirAbsolute: path.resolve(process.cwd(), parsed.data.UPLOAD_DIR),
} as const;

export type Env = typeof env;
