/**
 * Canonical Monorepo Package-Boundary & Forbidden-Import Matrix.
 *
 * Enforces the acyclic workspace DAG from docs/02_SYSTEM_ARCHITECTURE.md §3
 * and the production ban on @sellox/test-helpers from docs/12_TESTING_QA_STRATEGY.md §3.4.
 */

const CODE_EXT = '{ts,tsx,mts,cts,js,mjs,cjs}';

function withSubpaths(packages) {
  return packages.flatMap((pkg) => [pkg, `${pkg}/**`]);
}

function restrictedRule(packages, message, extraPatterns = []) {
  return {
    'no-restricted-imports': [
      'error',
      {
        patterns: [
          {
            group: [...withSubpaths(packages), ...extraPatterns],
            message,
          },
        ],
      },
    ],
  };
}

export const BOUNDARY_MATRIX = Object.freeze({
  configForbidden: [
    '@sellox/contracts',
    '@sellox/db',
    '@sellox/intelligence',
    '@sellox/domain',
    '@sellox/api',
    '@sellox/workers',
    '@sellox/mcp',
    '@sellox/mcp-stdio',
    '@sellox/admin',
    '@prisma/client',
    'prisma',
    'fastify',
    '@fastify',
    'ioredis',
    'bullmq',
    'socket.io',
    '@modelcontextprotocol/sdk',
    'next',
  ],
  contractsForbidden: [
    '@sellox/db',
    '@sellox/domain',
    '@sellox/intelligence',
    '@sellox/api',
    '@sellox/workers',
    '@sellox/mcp',
    '@sellox/mcp-stdio',
    '@sellox/admin',
    '@prisma/client',
    'prisma',
    'fastify',
    '@fastify',
    'ioredis',
    'bullmq',
    'socket.io',
    'next',
  ],
  dbForbidden: [
    '@sellox/domain',
    '@sellox/intelligence',
    '@sellox/api',
    '@sellox/workers',
    '@sellox/mcp',
    '@sellox/mcp-stdio',
    '@sellox/admin',
    'fastify',
    '@fastify',
    'socket.io',
    'bullmq',
    '@modelcontextprotocol/sdk',
    'next',
  ],
  intelligenceForbidden: [
    '@sellox/db',
    '@sellox/domain',
    '@sellox/api',
    '@sellox/workers',
    '@sellox/mcp',
    '@sellox/mcp-stdio',
    '@sellox/admin',
    '@prisma/client',
    'prisma',
    'fastify',
    '@fastify',
    'bullmq',
    'ioredis',
    'socket.io',
    'next',
  ],
  domainForbidden: [
    '@sellox/api',
    '@sellox/workers',
    '@sellox/mcp',
    '@sellox/mcp-stdio',
    '@sellox/admin',
    'fastify',
    '@fastify',
    'socket.io',
    '@socket.io',
    'bullmq',
    '@modelcontextprotocol/sdk',
    'next',
  ],
  domainPureCoreForbidden: [
    '@sellox/db',
    '@sellox/intelligence',
    '@sellox/api',
    '@sellox/workers',
    '@sellox/mcp',
    '@sellox/mcp-stdio',
    '@sellox/admin',
    '@prisma/client',
    'prisma',
    'ioredis',
    'fastify',
    '@fastify',
    'socket.io',
    '@socket.io',
    'bullmq',
    '@modelcontextprotocol/sdk',
    'next',
  ],
  apiForbidden: ['@sellox/workers', '@sellox/mcp', '@sellox/mcp-stdio', '@sellox/admin'],
  workersForbidden: [
    'fastify',
    '@fastify',
    '@sellox/api',
    '@sellox/mcp',
    '@sellox/mcp-stdio',
    '@sellox/admin',
    'next',
  ],
  mcpForbidden: [
    'fastify',
    '@fastify',
    'bullmq',
    '@sellox/api',
    '@sellox/workers',
    '@sellox/admin',
  ],
  mcpStdioForbidden: [
    '@sellox/db',
    '@sellox/domain',
    '@sellox/intelligence',
    '@sellox/api',
    '@sellox/workers',
    '@sellox/mcp',
    '@sellox/admin',
    '@prisma/client',
    'ioredis',
    'fastify',
    'bullmq',
  ],
  adminForbidden: [
    '@sellox/db',
    '@sellox/domain',
    '@sellox/intelligence',
    '@sellox/api',
    '@sellox/workers',
    '@sellox/mcp',
    '@prisma/client',
    'prisma',
    'ioredis',
    'bullmq',
    'fastify',
  ],
});

export const boundaryConfigs = [
  // 1. @sellox/config — leaf config package; imports zero @sellox/* or infra SDKs (02 §3)
  {
    name: 'sellox/boundaries/config',
    files: [`packages/config/**/*.${CODE_EXT}`],
    rules: restrictedRule(
      BOUNDARY_MATRIX.configForbidden,
      '@sellox/config is the root leaf package and cannot import other @sellox/* packages, Prisma, Fastify, or Redis (02 §3).',
    ),
  },

  // 2. @sellox/contracts — depends only on @sellox/config & Zod/OpenAPI tooling (02 §3)
  {
    name: 'sellox/boundaries/contracts',
    files: [`packages/contracts/**/*.${CODE_EXT}`],
    rules: restrictedRule(
      BOUNDARY_MATRIX.contractsForbidden,
      '@sellox/contracts cannot import @sellox/db, @sellox/domain, Prisma, Fastify, Redis, or BullMQ (02 §3).',
    ),
  },

  // 3. @sellox/db — depends on @sellox/config, @sellox/contracts, Prisma (02 §3)
  {
    name: 'sellox/boundaries/db',
    files: [`packages/db/**/*.${CODE_EXT}`],
    rules: restrictedRule(
      BOUNDARY_MATRIX.dbForbidden,
      '@sellox/db cannot import @sellox/domain, @sellox/intelligence, Fastify, Socket.IO, or BullMQ (02 §3).',
    ),
  },

  // 4. @sellox/intelligence — provider port + Gemini/mock; zero DB or Redis imports (02 §3)
  {
    name: 'sellox/boundaries/intelligence',
    files: [`packages/intelligence/**/*.${CODE_EXT}`],
    rules: restrictedRule(
      BOUNDARY_MATRIX.intelligenceForbidden,
      '@sellox/intelligence cannot import @sellox/db, @sellox/domain, Prisma, Fastify, BullMQ, or ioredis (02 §3).',
    ),
  },

  // 5. @sellox/domain — business logic; zero HTTP/queue/MCP/Next runtime imports (02 §3)
  {
    name: 'sellox/boundaries/domain',
    files: [`packages/domain/**/*.${CODE_EXT}`],
    rules: restrictedRule(
      BOUNDARY_MATRIX.domainForbidden,
      '@sellox/domain cannot import Fastify, Socket.IO, BullMQ, @modelcontextprotocol/sdk, Next.js, or runtime apps (02 §3).',
    ),
  },

  // 5b. @sellox/domain pure core (machines/, guards/) — strictly zero Postgres/Redis I/O (AGENTS.md §3)
  {
    name: 'sellox/boundaries/domain-pure-core',
    files: [
      `packages/domain/src/machines/**/*.${CODE_EXT}`,
      `packages/domain/src/guards/**/*.${CODE_EXT}`,
    ],
    rules: restrictedRule(
      BOUNDARY_MATRIX.domainPureCoreForbidden,
      'Pure domain state machines/guards must remain zero-I/O and cannot import @sellox/db, Prisma, or Redis (AGENTS.md §3).',
    ),
  },

  // 6. api/ — Fastify + Socket.IO ingress; cannot import sibling runtime apps (02 §3)
  {
    name: 'sellox/boundaries/api',
    files: [`api/**/*.${CODE_EXT}`],
    rules: restrictedRule(
      BOUNDARY_MATRIX.apiForbidden,
      'api/ cannot directly import from workers/, mcp/, admin/, or app/ (02 §3).',
      ['**/workers/src/**', '**/mcp/src/**', '**/admin/src/**'],
    ),
  },

  // 7. workers/ — BullMQ consumers; cannot import Fastify or sibling runtime apps (02 §3)
  {
    name: 'sellox/boundaries/workers',
    files: [`workers/**/*.${CODE_EXT}`],
    rules: restrictedRule(
      BOUNDARY_MATRIX.workersForbidden,
      'workers/ cannot import Fastify or directly import from api/, mcp/, or admin/ (02 §3).',
      ['**/api/src/**', '**/mcp/src/**', '**/admin/src/**'],
    ),
  },

  // 8. mcp/ — Streamable HTTP MCP host; cannot import Fastify, BullMQ, or sibling apps (02 §3)
  {
    name: 'sellox/boundaries/mcp',
    files: [`mcp/**/*.${CODE_EXT}`],
    rules: restrictedRule(
      BOUNDARY_MATRIX.mcpForbidden,
      'mcp/ cannot import Fastify, BullMQ, or sibling runtime modules from api/, workers/, or admin/ (02 §3).',
      ['**/api/src/**', '**/workers/src/**', '**/admin/src/**'],
    ),
  },

  // 9. packages/mcp-stdio — thin stdio-to-HTTP bridge (02 §3)
  {
    name: 'sellox/boundaries/mcp-stdio',
    files: [`packages/mcp-stdio/**/*.${CODE_EXT}`],
    rules: restrictedRule(
      BOUNDARY_MATRIX.mcpStdioForbidden,
      '@sellox/mcp-stdio cannot import @sellox/db, @sellox/domain, @sellox/intelligence, or ioredis (02 §3).',
    ),
  },

  // 10. admin/ — Next.js console calling /v1/admin/* over HTTPS; zero direct DB/domain/Redis (02 §3)
  {
    name: 'sellox/boundaries/admin',
    files: [`admin/**/*.${CODE_EXT}`],
    rules: restrictedRule(
      BOUNDARY_MATRIX.adminForbidden,
      'admin/ must consume @sellox/contracts and call /v1/admin/* over HTTPS without importing @sellox/db, @sellox/domain, Prisma, or Redis (02 §3).',
    ),
  },

  // 10b. web/ — Consumer Next.js SSR/SEO marketplace calling /v1/* over HTTPS; zero direct DB/domain/Redis
  {
    name: 'sellox/boundaries/web',
    files: [`web/**/*.${CODE_EXT}`],
    rules: restrictedRule(
      [...BOUNDARY_MATRIX.adminForbidden, '@sellox/admin'],
      'web/ must consume @sellox/contracts and call /v1/* over HTTPS without importing @sellox/db, @sellox/domain, Prisma, or Redis.',
    ),
  },

  // 11. Production src/ ban on @sellox/test-helpers (12 §3.4)
  // Placed after workspace rules with scoped src/ globs? Note: ESLint flat config merges rules by name,
  // so to preserve each workspace's own no-restricted-imports AND block @sellox/test-helpers in non-test src/,
  // we inject @sellox/test-helpers into every non-test src/ slice below!
];

const TEST_HELPERS_PATTERNS = [
  '@sellox/test-helpers',
  '@sellox/test-helpers/**',
  '**/packages/test-helpers/**',
];
const TEST_FILE_IGNORES = [
  'packages/test-helpers/**',
  '**/*.test.*',
  '**/*.spec.*',
  '**/__tests__/**',
  '**/test/**',
];

const PRODUCTION_SRC_SLICES = [
  {
    name: 'sellox/boundaries/no-test-helpers/config-src',
    files: [`packages/config/src/**/*.${CODE_EXT}`],
    base: BOUNDARY_MATRIX.configForbidden,
  },
  {
    name: 'sellox/boundaries/no-test-helpers/contracts-src',
    files: [`packages/contracts/src/**/*.${CODE_EXT}`],
    base: BOUNDARY_MATRIX.contractsForbidden,
  },
  {
    name: 'sellox/boundaries/no-test-helpers/db-src',
    files: [`packages/db/src/**/*.${CODE_EXT}`],
    base: BOUNDARY_MATRIX.dbForbidden,
  },
  {
    name: 'sellox/boundaries/no-test-helpers/intelligence-src',
    files: [`packages/intelligence/src/**/*.${CODE_EXT}`],
    base: BOUNDARY_MATRIX.intelligenceForbidden,
  },
  {
    name: 'sellox/boundaries/no-test-helpers/domain-src',
    files: [`packages/domain/src/**/*.${CODE_EXT}`],
    base: BOUNDARY_MATRIX.domainForbidden,
  },
  {
    name: 'sellox/boundaries/no-test-helpers/domain-pure-src',
    files: [
      `packages/domain/src/machines/**/*.${CODE_EXT}`,
      `packages/domain/src/guards/**/*.${CODE_EXT}`,
    ],
    base: BOUNDARY_MATRIX.domainPureCoreForbidden,
  },
  {
    name: 'sellox/boundaries/no-test-helpers/mcp-stdio-src',
    files: [`packages/mcp-stdio/src/**/*.${CODE_EXT}`],
    base: BOUNDARY_MATRIX.mcpStdioForbidden,
  },
  {
    name: 'sellox/boundaries/no-test-helpers/api-src',
    files: [`api/src/**/*.${CODE_EXT}`],
    base: BOUNDARY_MATRIX.apiForbidden,
    extra: ['**/workers/src/**', '**/mcp/src/**', '**/admin/src/**'],
  },
  {
    name: 'sellox/boundaries/no-test-helpers/workers-src',
    files: [`workers/src/**/*.${CODE_EXT}`],
    base: BOUNDARY_MATRIX.workersForbidden,
    extra: ['**/api/src/**', '**/mcp/src/**', '**/admin/src/**'],
  },
  {
    name: 'sellox/boundaries/no-test-helpers/mcp-src',
    files: [`mcp/src/**/*.${CODE_EXT}`],
    base: BOUNDARY_MATRIX.mcpForbidden,
    extra: ['**/api/src/**', '**/workers/src/**', '**/admin/src/**'],
  },
  {
    name: 'sellox/boundaries/no-test-helpers/admin-src',
    files: [`admin/src/**/*.${CODE_EXT}`, `admin/app/**/*.${CODE_EXT}`],
    base: BOUNDARY_MATRIX.adminForbidden,
  },
  {
    name: 'sellox/boundaries/no-test-helpers/web-src',
    files: [`web/src/**/*.${CODE_EXT}`, `web/app/**/*.${CODE_EXT}`],
    base: [...BOUNDARY_MATRIX.adminForbidden, '@sellox/admin'],
  },
];

for (const slice of PRODUCTION_SRC_SLICES) {
  boundaryConfigs.push({
    name: slice.name,
    files: slice.files,
    ignores: TEST_FILE_IGNORES,
    rules: restrictedRule(
      slice.base,
      'Forbidden cross-boundary import or production import of @sellox/test-helpers (02 §3, 12 §3.4).',
      [...(slice.extra ?? []), ...TEST_HELPERS_PATTERNS],
    ),
  });
}
