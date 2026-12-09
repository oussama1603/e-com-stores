import path from 'node:path';
import type { NextConfig } from 'next';

const backendUrl = process.env.BACKEND_URL ?? 'http://localhost:4000';
const monorepoRoot = path.join(__dirname, '..');

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  // The app imports @multistore/shared from the workspace root.
  turbopack: { root: monorepoRoot },
  outputFileTracingRoot: monorepoRoot,
  /**
   * The browser talks only to this origin. /api and /uploads are proxied to Express,
   * so the session cookie is first-party and no CORS setup is needed.
   */
  async rewrites() {
    return [
      { source: '/api/:path*', destination: `${backendUrl}/api/:path*` },
      { source: '/uploads/:path*', destination: `${backendUrl}/uploads/:path*` },
    ];
  },
  experimental: {
    // The proxy gives up after 30 seconds by default; AI design can take longer.
    proxyTimeout: 120_000,
  },
  sassOptions: {
    // Bootstrap 5.3 still uses Sass @import and legacy color functions.
    quietDeps: true,
    silenceDeprecations: ['import', 'global-builtin', 'color-functions', 'if-function'],
    // Lets Bootstrap's own relative imports resolve when it is imported inside @layer.
    loadPaths: [path.join(monorepoRoot, 'node_modules/bootstrap/scss')],
  },
};

export default nextConfig;
