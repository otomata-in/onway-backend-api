/**
 * @sellox/config — Root Barrel Exports
 *
 * Leaf package in the Sell-Ox monorepo DAG:
 * Zero imports from any other @sellox/* package, Prisma, Fastify, or Redis.
 */

export * from './constants.js';
export * from './env.js';
export * from './logger.js';
export * from './i18n/regionalLocales.js';
