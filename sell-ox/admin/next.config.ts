import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { NextConfig } from 'next';

const adminDir = path.dirname(fileURLToPath(import.meta.url));

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  outputFileTracingRoot: path.resolve(adminDir, '..'),
  transpilePackages: ['@sellox/contracts'],
  eslint: {
    // Monorepo ESLint 9 flat config + DAG boundaries run via `pnpm --filter @sellox/admin lint`
    ignoreDuringBuilds: true,
  },
};

export default nextConfig;
