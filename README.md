# Account Maintenance System

A full-stack web application for maintaining a shared financial account: income,
expenses, members, categories, reports and website customization. Built with
Next.js (App Router), TypeScript, Prisma, PostgreSQL and Tailwind CSS.

- Public visitors can view the dashboard, transaction history and member balances
  without logging in. They cannot modify anything.
- Administrators log in to manage members, transactions, categories, reports and
  website customization. Admin accounts are created directly in the database —
  there is no public registration or sign-up.

## Prerequisites

- Node.js 20+
- PostgreSQL 14+ (a local instance works fine for development)

## 1. Configure the database

Create a database and a least-privilege application user, then set `DATABASE_URL`
in `.env` (see `.env` for the format already used in this project):

```sql
CREATE DATABASE account_maintenance;
CREATE USER app_user WITH PASSWORD 'change-me';
GRANT ALL PRIVILEGES ON DATABASE account_maintenance TO app_user;
```

`.env` also holds `SESSION_SECRET` (a random string, 32+ characters) used to
encrypt the admin session cookie, `MAX_UPLOAD_SIZE_BYTES` for image uploads,
and `BLOB_READ_WRITE_TOKEN` for background/avatar image storage (see
[Deploying to Vercel](#deploying-to-vercel)). Generate a secret with:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

## 2. Install dependencies and run migrations

```bash
npm install
npx prisma migrate dev
```

## 3. Create the first administrator

No admin account exists until you create one. The seed script creates an admin
and the default income/expense categories:

```bash
# Windows (PowerShell) / any shell with env vars set inline:
SEED_ADMIN_USERNAME=admin SEED_ADMIN_PASSWORD='YourStrongPassword123!' npm run db:seed
```

If you omit the environment variables, it defaults to username `admin` and
password `ChangeMe@123` — **change this password immediately after first login**
from Admin > Settings. Passwords are hashed with bcrypt before storage; this
application never stores or exposes plain-text passwords.

To add further administrators later, insert directly into the `admins` table
with a bcrypt hash of the chosen password (do not insert plain text), e.g. via
a short Node script using `bcryptjs`.

## 4. Run the app

```bash
npm run dev      # development server
npm run build    # production build
npm start        # production server (after build)
```

Visit `/` for the public dashboard and `/admin/login` to sign in as an
administrator.

## Project structure notes

- `prisma/schema.prisma` — database schema (admins, members, categories,
  transactions, website_settings, audit_logs).
- `src/app/(public)` — public-facing dashboard and transaction history (no auth).
- `src/app/admin` — admin screens, protected by `src/proxy.ts` (session check)
  and by `requireAdminSession()` in every admin API route as defense in depth.
- `src/app/api/admin/*` — admin-only REST endpoints (members, transactions,
  categories, reports, website settings, audit logs, password change).
- `src/app/api/public/*` — read-only endpoints backing the public dashboard.
- `src/lib/reports/` — report generation plus PDF (pdfkit) and Excel (exceljs)
  export rendering.
- `src/lib/blobStorage.ts` — uploads/deletes background and avatar images via
  Vercel Blob; the returned HTTPS URL is stored directly in the database.

All figures are in Indian Rupees (₹). All dashboard values, reports and
transaction histories are computed live from the PostgreSQL database — nothing
is mocked.

## Deploying to Vercel

The app is ready to deploy to Vercel as-is, with the following setup:

1. **Database** — use a Postgres provider with a *pooled* connection string
   (e.g. Neon or Supabase's pooled URL, or Vercel Postgres). Serverless
   functions scale out to many concurrent instances; an unpooled connection
   string will exhaust `max_connections` under load. Set it as `DATABASE_URL`
   in the Vercel project's environment variables.

2. **Run migrations against the production database** before or right after
   your first deploy — Vercel's build step does not do this automatically:

   ```bash
   DATABASE_URL="<production-url>" npx prisma migrate deploy
   ```

3. **Image storage** — background and avatar images are stored in [Vercel
   Blob](https://vercel.com/docs/storage/vercel-blob), since serverless
   functions have a read-only filesystem. In the Vercel dashboard, create a
   Blob store under Storage and connect it to the project; this sets the
   `BLOB_READ_WRITE_TOKEN` environment variable automatically. For local
   development, create a store the same way and copy its token into `.env`.

4. **Environment variables** — set in the Vercel project settings:
   `DATABASE_URL`, `SESSION_SECRET`, `BLOB_READ_WRITE_TOKEN`, and optionally
   `MAX_UPLOAD_SIZE_BYTES`.

5. **Build** — `npm install` triggers `prisma generate` via the `postinstall`
   script, so no extra build configuration is needed; Vercel's default
   `next build` command works unchanged.

Note: the in-memory rate limiter (`src/lib/rateLimit.ts`) resets on each
serverless cold start and isn't shared across concurrent instances. This is a
soft limitation, not a blocker — swap it for a shared store (e.g. Redis) if
you need strict rate limiting at scale.
