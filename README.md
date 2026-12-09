# Feature Flags Platform

A portfolio project for managing boolean feature flags per environment. The application uses Next.js, TypeScript, PostgreSQL, raw SQL, and Tailwind CSS.

## Prerequisites

- Node.js and npm
- Docker with Docker Compose

## Local setup

Install the application dependencies:

```bash
npm install
```

Start PostgreSQL and pgAdmin:

```bash
docker compose up -d
```

Apply the migrations in numeric order. Each migration should be applied once:

```bash
for migration in migrations/*.sql; do
  docker exec -i feature-flags-postgres \
    psql -v ON_ERROR_STOP=1 \
    -U feature_flags_user \
    -d feature_flags \
    < "$migration"
done
```

Seed the predefined project, environments, feature flags, and configurations. The seed is intended to be run once against a fresh database:

```bash
docker exec -i feature-flags-postgres \
  psql -v ON_ERROR_STOP=1 \
  -U feature_flags_user \
  -d feature_flags \
  < seeds/001_feature_flags_demo.sql
```

Create the local environment file from the committed example:

```bash
cp .env.example .env.local
```

Start the development server:

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). The root route redirects to the projects screen.

## Verify the seed

The seed creates one project, three environments, four flags, and twelve environment-specific configurations. To inspect them:

```bash
docker exec feature-flags-postgres \
  psql \
  -U feature_flags_user \
  -d feature_flags \
  -c "SELECT ff.key AS flag, e.key AS environment, ffc.value FROM feature_flag_configurations AS ffc JOIN feature_flags AS ff ON ff.id = ffc.feature_flag_id JOIN environments AS e ON e.id = ffc.environment_id ORDER BY ff.key, e.display_order;"
```

## Database files

- `migrations/` contains schema changes and must be applied in numeric order.
- `seeds/` contains development data applied after all migrations.
- `.env.local` contains local credentials and is intentionally not committed.
- `.env.example` documents the expected local connection string.

## Authentication and project access (M2.5)

Authentication uses Auth.js with GitHub OAuth and database sessions through the
existing `pg` pool. The Auth.js beta and PostgreSQL adapter are pinned. Run in the
Node.js runtime; no ORM or Proxy is required.

After upgrading an existing database, apply **only** migrations `009` and `010`
using the same `psql -v ON_ERROR_STOP=1` procedure above. Do not rerun migrations
`001`–`008`. Fresh databases should apply all migrations in numeric order before
running the demo seed. Existing projects and flags are preserved; no memberships
are created by migrations, seeds, or login.

Create a GitHub OAuth App under GitHub Settings → Developer settings → OAuth Apps.
Use `http://localhost:3000` as the local homepage and
`http://localhost:3000/api/auth/callback/github` as the authorization callback URL.
Use a separate OAuth App for production with its HTTPS origin and corresponding
callback URL. Add its client ID and secret to `.env.local` as `AUTH_GITHUB_ID` and
`AUTH_GITHUB_SECRET`. Generate `AUTH_SECRET` with `openssl rand -base64 32` and
keep all three values private. Restart the development server after changing them.
Set `AUTH_URL` to the canonical application origin (`http://localhost:3000`
locally and the actual HTTPS origin in production). This also enables Auth.js
host trust for production builds; only configure trusted reverse proxies at
deployment. Do not blindly trust arbitrary forwarded hosts.

Open `/login` and sign in. New users see **No project access**. An operator with
database access must explicitly provision each project admin. All memberships
have the single role `admin`, which permits every existing project operation;
there is no global admin, invitation flow, or membership-management UI.

### Grant and revoke access

The user must sign in once before provisioning. Open psql:

```bash
docker exec -it feature-flags-postgres psql -v ON_ERROR_STOP=1 \
  -U feature_flags_user -d feature_flags
```

Inspect users and projects, then explicitly grant access using their internal IDs:

```sql
SELECT id, name, email FROM users;
SELECT id, name FROM projects;

-- Replace these example IDs with the intended project and user.
INSERT INTO project_memberships (project_id, user_id, role)
VALUES (1, 7, 'admin')
ON CONFLICT (project_id, user_id) DO NOTHING;

-- Revoke that membership:
DELETE FROM project_memberships
WHERE project_id = 1 AND user_id = 7;
```

If identity is ambiguous, compare the stored GitHub account ID with the intended
GitHub account before granting access. Names and emails alone do not prove identity:

```sql
SELECT u.id, u.name, u.email, a."providerAccountId" AS github_account_id
FROM users AS u
JOIN accounts AS a ON a."userId" = u.id
WHERE a.provider = 'github';
```

Memberships are queried on each operation, so revocation blocks subsequent
requests even from an already-open page. Previously delivered content remains
visible until navigation or refresh.

Auth.js manages session expiry/renewal with its defaults. Signing out deletes the
current database session. To invalidate all sessions for a user, delete their
rows from `sessions` by `"userId"`. Database outages deny access rather than
falling back to anonymous project access.

### Verification

```bash
npm run lint
npx tsc --noEmit
npm run build
```

Before deployment, manually verify GitHub login, cancellation/retry, repeat login,
logout, and an expired session. With two GitHub accounts, confirm that a fresh
account has no memberships, explicit grants expose only the intended project,
and direct URLs and stale forms stop working after revocation. Keep tokens and
session cookies out of logs.
