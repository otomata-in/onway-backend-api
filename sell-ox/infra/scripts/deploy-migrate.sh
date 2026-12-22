#!/usr/bin/env bash
# infra/scripts/deploy-migrate.sh
# Zero-downtime Prisma migration runner enforcing direct (non-PgBouncer) Neon connection
# and lock_timeout=2000ms safety bounds (docs/13_DEVOPS_ENVIRONMENTS.md §4.4, §5.3).

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
REPO_ROOT="$(cd "${SCRIPT_DIR}/../.." && pwd)"

DRY_RUN="false"
for arg in "$@"; do
  case "$arg" in
    --dry-run|--validate-only)
      DRY_RUN="true"
      ;;
    *)
      echo "[deploy-migrate] ERROR: Unknown flag '$arg' (supported: --dry-run)" >&2
      exit 2
      ;;
  esac
done

if [[ -z "${DIRECT_URL:-}" ]]; then
  echo "[deploy-migrate] FATAL: DIRECT_URL is required and must point to the unpooled PostgreSQL endpoint." >&2
  exit 1
fi

if [[ ! "${DIRECT_URL}" =~ ^postgres(ql)?:// ]]; then
  echo "[deploy-migrate] FATAL: DIRECT_URL must use postgres:// or postgresql:// scheme." >&2
  exit 1
fi

# Reject Neon PgBouncer transaction-pooler endpoints (-pooler hostname or pgbouncer=true query param):
# Prisma advisory locks and concurrent DDL require a direct session connection.
if [[ "${DIRECT_URL}" == *"-pooler."* ]] || [[ "${DIRECT_URL,,}" == *"pgbouncer=true"* ]]; then
  echo "[deploy-migrate] FATAL: DIRECT_URL points to a PgBouncer pooler endpoint (-pooler / pgbouncer=true)." >&2
  echo "[deploy-migrate]        Use the direct unpooled Neon compute hostname for migrations." >&2
  exit 1
fi

LOCK_TIMEOUT_MS="${SELLOX_MIGRATE_LOCK_TIMEOUT_MS:-2000}"
STATEMENT_TIMEOUT_MS="${SELLOX_MIGRATE_STATEMENT_TIMEOUT_MS:-30000}"

export DATABASE_URL="${DIRECT_URL}"
export DIRECT_URL="${DIRECT_URL}"
export PGOPTIONS="${PGOPTIONS:+$PGOPTIONS }-c lock_timeout=${LOCK_TIMEOUT_MS} -c statement_timeout=${STATEMENT_TIMEOUT_MS}"

echo "[deploy-migrate] Direct connection verified (non-pooler). PGOPTIONS='${PGOPTIONS}'"

if [[ "${DRY_RUN}" == "true" ]]; then
  echo "[deploy-migrate] --dry-run complete: environment and DIRECT_URL guards passed."
  exit 0
fi

cd "${REPO_ROOT}"

echo "[deploy-migrate] Executing prisma migrate deploy..."
pnpm --filter @sellox/db exec prisma migrate deploy

echo "[deploy-migrate] Verifying prisma migrate status..."
pnpm --filter @sellox/db exec prisma migrate status

echo "[deploy-migrate] Database migrations applied cleanly."
