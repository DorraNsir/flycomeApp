# Flycome

Monorepo for the Flycome web app, API and mobile app.

| Path                         | What it is                                        | Dev URL                 |
| ---------------------------- | ------------------------------------------------- | ----------------------- |
| `apps/web`                   | Next.js (App Router)                              | <http://localhost:3000> |
| `apps/api`                   | NestJS REST API, owns the database through Prisma | <http://localhost:3001> |
| `apps/mobile`                | React Native with Expo                            | Expo on port 8081       |
| `packages/shared`            | Types and utilities used by more than one app     |                         |
| `packages/eslint-config`     | Shared ESLint presets                             |                         |
| `packages/typescript-config` | Shared TypeScript presets                         |                         |
| `infrastructure/docker`      | Files mounted into Docker services                |                         |

More detail: [Architecture](docs/ARCHITECTURE.md) · [Development](docs/DEVELOPMENT.md) ·
[Database](docs/DATABASE.md)

## Prerequisites

- Node.js 24.11 or later (`nvm install` reads `.nvmrc`)
- pnpm 12 (`npm install -g pnpm@12`)
- Docker with Docker Compose v2
- Git
- For mobile: Expo Go on a phone, an Android emulator, or an iOS simulator

Do **not** install PostgreSQL. It runs in Docker.

## Getting started

```bash
git clone <repository-url>
cd flycome
pnpm install
cp .env.example .env
cp apps/mobile/.env.example apps/mobile/.env.local
pnpm db:up        # start PostgreSQL and wait until it is healthy
pnpm db:deploy    # apply the committed migrations
pnpm dev          # start web, API and mobile
```

Check it: <http://localhost:3001/health> returns `{"status":"ok","database":"up"}`.

If port 5432 is already in use, see
[Troubleshooting](docs/DEVELOPMENT.md#troubleshooting).

## Environment variables

| File                     | Used by                          | Template                   |
| ------------------------ | -------------------------------- | -------------------------- |
| `.env` (repository root) | Docker Compose, Prisma, API, web | `.env.example`             |
| `apps/mobile/.env.local` | Mobile                           | `apps/mobile/.env.example` |

Both files are ignored by Git. Mobile has its own because a phone cannot reach your computer through
`localhost` ([details](docs/DEVELOPMENT.md#mobile-api-url)).

## Commands

Run everything from the repository root.

| Command                                             | Purpose                                      |
| --------------------------------------------------- | -------------------------------------------- |
| `pnpm dev`                                          | Start all three apps                         |
| `pnpm dev:web` / `pnpm dev:api` / `pnpm dev:mobile` | Start one app                                |
| `pnpm build`                                        | Build everything                             |
| `pnpm lint` / `pnpm typecheck`                      | Check code                                   |
| `pnpm format` / `pnpm format:check`                 | Fix / check formatting                       |
| `pnpm db:up` / `pnpm db:down`                       | Start / stop PostgreSQL (data is kept)       |
| `pnpm db:logs`                                      | Follow PostgreSQL logs                       |
| `pnpm db:migrate --name <name>`                     | Create and apply a migration                 |
| `pnpm db:deploy`                                    | Apply committed migrations                   |
| `pnpm db:status`                                    | List migrations that are not applied         |
| `pnpm db:check`                                     | Fail if the database differs from the schema |
| `pnpm db:generate`                                  | Regenerate the Prisma client                 |
| `pnpm db:studio`                                    | Browse the data                              |
| `pnpm accounts list`                                | List the repairer accounts                   |
| `pnpm accounts approve <email>`                     | Approve an account and print its login       |
| `pnpm accounts refuse <email>`                      | Refuse an account and log it out             |

> **Never run `docker compose down -v` in normal development.** The `-v` deletes your database.

## Changing the database

1. Edit `apps/api/prisma/schema.prisma`.
2. Run `pnpm db:migrate --name describe_the_change`.
3. Review the generated SQL and commit it with your code.

Teammates run `pnpm db:deploy` after pulling. Rules and conflict handling are in
[docs/DATABASE.md](docs/DATABASE.md).

## Git workflow

1. Create a branch from `main`: `git switch -c feature/short-description`.
2. Implement the change.
3. If the database changes, create a Prisma migration.
4. Commit the migration files together with the code that needs them.
5. Open a pull request. CI checks formatting, linting, types, builds and migrations.
6. Get a review, then merge.
