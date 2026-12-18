# health-tracker

pnpm + Turborepo monorepo.

| Path            | What                                                                                              |
| --------------- | ------------------------------------------------------------------------------------------------- |
| `apps/goals`    | Fremo Goals, the goal tracker (Next.js, port 3000)                                                |
| `apps/health`   | Fremo Health, food and calories (Next.js, port 3001)                                              |
| `packages/db`   | Drizzle schema, client, drizzle-kit config                                                        |
| `packages/auth` | better-auth server config                                                                         |
| `packages/ui`   | shadcn components (Base UI), `cn`, theme CSS. Add components with `pnpm dlx shadcn add` from here |

## Develop

```bash
pnpm install
docker-compose up -d   # local Postgres
pnpm db:migrate        # apply schema migrations
pnpm db:seed           # optional test users
pnpm dev
```

Environment lives in one `.env.local` at the repo root (`FREMO_DATABASE_URL`, `FREMO_BETTER_AUTH_SECRET`, `FREMO_GOOGLE_CLIENT_ID`, `FREMO_GOOGLE_CLIENT_SECRET`, and `BETTER_AUTH_URL`, which differs per app). Next loads it through `@next/env`, drizzle-kit through `process.loadEnvFile`, the seed script through `tsx --env-file`.

Health signs in against its own origin (`HEALTH_URL`, default `http://localhost:3001` in dev). For one login across subdomains in prod, set `FREMO_AUTH_COOKIE_DOMAIN` (e.g. `.fremo.app`) and `FREMO_AUTH_TRUSTED_ORIGINS` (comma-separated app URLs) on both projects.

Other root scripts: `pnpm build`, `pnpm lint`, `pnpm typecheck`, `pnpm db:studio`, `pnpm db:push`, `pnpm format`.

### Changing the schema

Edit `packages/db/src/schema`, then run `pnpm db:generate` and commit the new SQL file in `packages/db/drizzle` with the change. Read it before merging: it's exactly what runs on prod. Tests and the QA stack build their databases from these files, so a schema change without one shows up there first.

Migrations only add: new tables, new nullable or defaulted columns. Both apps read the same database, and the old Goals deploy and the live Health deploy keep running while a migration applies, so a drop or rename breaks them. Ship those in a later PR, once no deployed code reads the old name.

A local database built with `db:push` has no migration history, so `db:migrate` fails on it. Reset it (`docker-compose down -v`) and migrate again.

## Deploy

Vercel: one project per app, root directory `apps/goals` or `apps/health`. Production Goals builds run `pnpm db:migrate` against the prod database after `next build` and before the deploy goes live (`apps/goals/vercel.json`), so a merged migration reaches prod with the deploy. A failed compile leaves the schema alone; a failed migration fails the build and the previous deploy keeps serving. Only Goals migrates, so Health can go live a moment before the migration lands, one more reason migrations only add.

## QA stack

A throwaway copy of Goals and Health per worktree (own Postgres, seeded test users, random ports), for agents and parallel QA:

```bash
scripts/qa-stack up     # prints the app URL when healthy
scripts/qa-stack sql -e 'select email from "user"'
scripts/qa-stack down   # drops the database and containers
```

Settings in `scripts/qa-stack.conf`. It reads the root `.env.local` (the worktree's, else the main checkout's) and overrides the database, auth URLs and Google keys.
