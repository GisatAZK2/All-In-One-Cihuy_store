# Database migrations

The `database` package defaults to `DB_PROVIDER=mysql` and also accepts `postgres`
or `sqlite`. Set
`DATABASE_URL` for PostgreSQL/MySQL; SQLite uses `SQLITE_DATABASE_PATH` and
defaults to `./data/cihuy.sqlite`. PostgreSQL migrations require a direct SQL
connection string even when the API also uses Supabase REST. No Supabase service
key is needed by the migration runner.

Run `npm run migrate` and `npm run migrate:status` from this directory. Run
`npm run seed` to insert the five configured categories and the other optional
reference data. The category seed is idempotent and updates the five supplied IDs.
The SQL
files are the PostgreSQL migration source. MySQL and SQLite use the existing
Knex schema builder at `backend-admin/api/database/schema.ts`, which mirrors
those tables and applies its incremental columns idempotently. Both paths track
the same migration filenames and checksums in `_migrations`; applied migration
files are immutable. Add a new numbered file for schema changes.

The SQL function/trigger examples supplied outside the repository use PostgreSQL
PL/pgSQL and PostgreSQL features such as JSONB, `pg_notify`, and `ON CONFLICT`.
They are not installed as part of MySQL/SQLite migrations. Keep shared business
rules in application models and use provider-specific database features only as
optional adapters. PostgreSQL extensions shown in the screenshots are not
enabled automatically: extension availability and privileges depend on the
target PostgreSQL service.

Run `npm run seed:demo` to seed one demo seller and three sample products
without running the other seeders. One product has two variants; the other two
have none. Database migrations and the category seed must already be applied.

Google sign-in is direct OpenID Connect: the browser obtains a Google ID token,
and the backend verifies its signature, audience, subject, and verified email
before issuing the Cihuy session. Supabase is optional for this flow; configure
`GOOGLE_CLIENT_ID` on the backend and the matching public client ID in each
browser app.
