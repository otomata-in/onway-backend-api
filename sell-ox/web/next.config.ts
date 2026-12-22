import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { NextConfig } from 'next';

const webDir = path.dirname(fileURLToPath(import.meta.url));

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  outputFileTracingRoot: path.resolve(webDir, '..'),
  transpilePackages: ['@sellox/contracts', '@sellox/config'],
  eslint: {
    // Monorepo ESLint 9 flat config + DAG boundaries run via `pnpm --filter @sellox/web lint`
    ignoreDuringBuilds: true,
  },
};

export default nextConfig;

