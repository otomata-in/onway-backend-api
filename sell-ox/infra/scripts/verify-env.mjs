#!/usr/bin/env node
/**
 * infra/scripts/verify-env.mjs
 *
 * Pre-deploy environment validator running `@sellox/config` `parseEnv` (including
 * fail-closed production guards in `ProdConfigSecurityError`) prior to container
 * promotion or migration execution (`docs/13_DEVOPS_ENVIRONMENTS.md §1.3`).
 *
 * Usage:
 *   node infra/scripts/verify-env.mjs [--profile all|api|workers|mcp|db]
 */

import console from 'node:console';
import path from 'node:path';
import process from 'node:process';
import { fileURLToPath, pathToFileURL } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function loadConfigModule() {
  const localDistPath = path.resolve(__dirname, '../../packages/config/dist/index.js');
  try {
    return await import(pathToFileURL(localDistPath).href);
  } catch {
    return await import('@sellox/config');
  }
}

function parseCliProfile(argv, env) {
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--profile' && typeof argv[i + 1] === 'string') {
      return argv[i + 1].trim();
    }
    if (typeof arg === 'string' && arg.startsWith('--profile=')) {
      return arg.slice('--profile='.length).trim();
    }
  }
  return (env.SELLOX_SERVICE_PROFILE ?? 'all').trim();
}

async function main() {
  const {
    parseEnv,
    SERVICE_PROFILES,
    EnvValidationError,
    ProdConfigSecurityError,
  } = await loadConfigModule();

  const profile = parseCliProfile(process.argv.slice(2), process.env);
  if (!SERVICE_PROFILES.includes(profile)) {
    console.error(
      `[verify-env] ERROR: Invalid profile "${profile}". Expected one of: ${SERVICE_PROFILES.join(', ')}`,
    );
    process.exit(2);
  }

  try {
    const validated = parseEnv(process.env, { profile });
    console.log(
      JSON.stringify({
        ok: true,
        profile,
        nodeEnv: validated.NODE_ENV,
        logLevel: validated.LOG_LEVEL,
        aiProvider: validated.AI_PROVIDER,
        fcmMode: validated.FCM_MODE,
        featureMcpWrites: validated.FEATURE_MCP_WRITES,
        oauthEnabled: validated.OAUTH_ENABLED,
      }),
    );
  } catch (err) {
    if (err instanceof ProdConfigSecurityError || err instanceof EnvValidationError) {
      console.error(`[verify-env] FAILED (${err.name}): ${err.message}`);
      process.exit(1);
    }
    console.error(
      `[verify-env] UNEXPECTED ERROR: ${err instanceof Error ? err.message : String(err)}`,
    );
    process.exit(1);
  }
}

await main();
