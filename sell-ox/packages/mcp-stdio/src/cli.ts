#!/usr/bin/env node
/**
 * CLI entrypoint for `@sellox/mcp-stdio` (`npx -y @sellox/mcp-stdio`).
 * Connects `process.stdin`/`process.stdout` strictly for JSON-RPC 2.0 while routing
 * all diagnostics to `process.stderr`.
 */

import { McpStdioBridge, parseBridgeConfig } from './bridge.js';

const config = parseBridgeConfig(process.argv.slice(2), process.env, process.stderr);
const bridge = new McpStdioBridge({
  ...config,
  stdin: process.stdin,
  stdout: process.stdout,
  stderr: process.stderr,
});

const shutdown = (): void => {
  void bridge.stop().finally(() => {
    process.exit(0);
  });
};

process.once('SIGTERM', shutdown);
process.once('SIGINT', shutdown);

bridge.start();
