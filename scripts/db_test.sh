#!/usr/bin/env bash
# Applies the migrations and seed to a THROWAWAY plain PostgreSQL and runs supabase/tests/rls.sql.
#
#   DATABASE_URL=postgres://postgres:postgres@localhost:5432/postgres bash scripts/db_test.sh
#
# Never point this at a real Supabase project: it creates roles and test users.
set -euo pipefail
: "${DATABASE_URL:?Set DATABASE_URL to a throwaway Postgres database (it will be modified)}"
cd "$(dirname "$0")/.."

psql_run() { psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -q "$@"; }

echo "-> bootstrapping Supabase stand-ins"; psql_run -f supabase/tests/00_bootstrap.sql
for migration in supabase/migrations/*.sql; do
  echo "-> applying $migration"; psql_run -f "$migration"
done
echo "-> loading seed data"; psql_run -f supabase/seed.sql
echo "-> running security tests"; psql_run -t -A -f supabase/tests/rls.sql
