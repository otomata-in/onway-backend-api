-- 0000_extensions/migration.sql
-- Canonical Sell-Ox PostgreSQL 16 Extensions Bootstrap (00 §1 D-05, 03 §1.2, 03 §4.1)
-- Must execute via DIRECT_URL prior to 0001_initial_schema.

CREATE EXTENSION IF NOT EXISTS postgis;
CREATE EXTENSION IF NOT EXISTS vector;
CREATE EXTENSION IF NOT EXISTS pg_trgm;
CREATE EXTENSION IF NOT EXISTS unaccent;
CREATE EXTENSION IF NOT EXISTS citext;
CREATE EXTENSION IF NOT EXISTS pgcrypto;
