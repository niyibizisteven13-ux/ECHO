#!/usr/bin/env bash
# One-time setup of Echo's login on Ubuntu, no Docker: Postgres 16 + Supabase Auth built from source.
# Run from the repo root: bash scripts/local/setup.sh   (needs sudo, git, and internet for apt and Go)
set -euo pipefail
HERE="$(cd "$(dirname "$0")" && pwd)"; ROOT="$(cd "$HERE/../.." && pwd)"
AUTH_DIR="${AUTH_DIR:-$HOME/supabase}"; AUTH_VERSION="v2.200.0"
SECRET="$(grep ^GOTRUE_JWT_SECRET= "$HERE/auth.env" | cut -d= -f2)"

sudo apt-get install -y postgresql golang-go
sudo service postgresql start

# Database, the roles Supabase uses, and the auth schema.
sudo -u postgres psql -v ON_ERROR_STOP=1 <<SQL
select 'create database echo' where not exists (select from pg_database where datname='echo')\gexec
SQL
sudo -u postgres psql -d echo -v ON_ERROR_STOP=1 <<SQL
do \$\$ begin
  if not exists (select from pg_roles where rolname='anon') then create role anon nologin noinherit; end if;
  if not exists (select from pg_roles where rolname='authenticated') then create role authenticated nologin noinherit; end if;
  if not exists (select from pg_roles where rolname='service_role') then create role service_role nologin noinherit bypassrls; end if;
  if not exists (select from pg_roles where rolname='supabase_auth_admin') then create role supabase_auth_admin login password 'local-auth-pass' createrole; end if;
end \$\$;
create schema if not exists auth authorization supabase_auth_admin;
grant anon, authenticated, service_role to supabase_auth_admin;
grant create on database echo to supabase_auth_admin;
alter role supabase_auth_admin set search_path = auth;
SQL

# Build Supabase Auth from source (GitHub release downloads may be blocked; git clone works).
mkdir -p "$AUTH_DIR"
[ -d "$AUTH_DIR/auth" ] || git clone --depth 1 --branch "$AUTH_VERSION" https://github.com/supabase/auth "$AUTH_DIR/auth"
(cd "$AUTH_DIR/auth" && GOTOOLCHAIN=auto go build -o "$AUTH_DIR/gotrue" .)
cp "$HERE/auth.env" "$AUTH_DIR/gotrue.env"
(cd "$AUTH_DIR/auth" && set -a && . "$AUTH_DIR/gotrue.env" && set +a && "$AUTH_DIR/gotrue" migrate)

# Echo's own tables and rules.
for f in "$ROOT"/supabase/migrations/*.sql; do sudo -u postgres psql -q -d echo -v ON_ERROR_STOP=1 -f "$f"; done

# Public keys for the app (app/.env.local is gitignored).
{ echo "NEXT_PUBLIC_SUPABASE_URL=http://127.0.0.1:54321"; node "$HERE/keys.mjs" "$SECRET" | grep ANON; } > "$ROOT/app/.env.local"
echo "Done. Next: bash scripts/local/start.sh"
