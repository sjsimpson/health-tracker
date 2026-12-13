# health-tracker

pnpm + Turborepo monorepo.

| Path | What |
|---|---|
| `apps/goals` | Goal tracker (Next.js) |
| `packages/db` | Drizzle schema, client, drizzle-kit config |
| `packages/auth` | better-auth server config |
| `packages/ui` | shadcn components (Base UI), `cn`, theme CSS. Add components with `pnpm dlx shadcn add` from here |

## Develop

```bash
pnpm install
docker-compose up -d   # local Postgres
pnpm db:push           # apply schema
pnpm db:seed           # optional test users
pnpm dev
```

Environment lives in one `.env.local` at the repo root (`DATABASE_URL`, `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL`, `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`). Next loads it through `@next/env`, drizzle-kit through `process.loadEnvFile`, the seed script through `tsx --env-file`.

Other root scripts: `pnpm build`, `pnpm lint`, `pnpm typecheck`, `pnpm db:studio`, `pnpm db:generate`, `pnpm format`.

## Deploy

Vercel project root directory: `apps/goals`.

## QA stack

A throwaway copy of the app per worktree (own Postgres, seeded test users, random ports), for agents and parallel QA:

```bash
scripts/qa-stack up     # prints the app URL when healthy
scripts/qa-stack sql -e 'select email from "user"'
scripts/qa-stack down   # drops the database and containers
```

Settings in `scripts/qa-stack.conf`. It reads the root `.env.local` (the worktree's, else the main checkout's) and overrides the database, auth URL and Google keys.
