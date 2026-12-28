# Architecture

```text
apps/web ─────┐
              ├── HTTP/REST ──> apps/api ── Prisma ──> PostgreSQL (Docker)
apps/mobile ──┘

packages/shared             used by web, mobile and api
packages/eslint-config      used by every package that has code
packages/typescript-config  used by every package that has code
```

## Boundaries

- Only `apps/api` talks to the database. Web and mobile go through the REST API.
- Apps never import from each other. Code needed by two apps goes in `packages/shared`.
- `packages/shared` runs in Node, browsers and React Native, so it must not import Node, DOM, React or
  Prisma code.
- Keep app-specific code in its app. Move it to `shared` when a second app needs it, not before.

## Conventions

- Files and folders: `kebab-case`. NestJS files add their role: `users.service.ts`, `users.module.ts`.
- React components: `PascalCase` names. Types and classes: `PascalCase`. Constants: `UPPER_SNAKE_CASE`.
- API code is organised by feature: one folder and one Nest module per feature under `apps/api/src`.
- Relative imports in `apps/api` and `packages/shared` end in `.js`, even for `.ts` files. Both are
  native ES modules, and Node requires the extension.

## Decisions

**Prisma 7.10, not 8.** Prisma 8 replaces the CLI with a new product line, and `@prisma/client` has no
stable version 8. `prisma`, `@prisma/client` and `@prisma/adapter-pg` must always have the same version.
Ignore the "Update available" banner that the CLI prints.

**TypeScript 6.0, not 7.** `typescript-eslint` supports versions below 6.1, and Expo SDK 58 and the
NestJS CLI both target 6.0.

**ESLint 9, not 10.** `eslint-plugin-react`, used by the Next.js and Expo presets, crashes on ESLint 10.
ESLint 9 is marked deprecated on npm, so upgrade as soon as that plugin supports 10.

**One React version, chosen by Expo.** Each Expo SDK requires an exact React version. The pnpm catalog
in `pnpm-workspace.yaml` pins it for web and mobile. Upgrade React only together with Expo.

**PostgreSQL volume on `/var/lib/postgresql`.** From version 18 the image keeps its data in
`/var/lib/postgresql/18/docker`. The older `/var/lib/postgresql/data` mount is not the right path for it.

**One root `.env`.** Docker Compose, Prisma, the API and the web app read the same file, so the database
settings exist once. Variables already set in the environment take precedence, which is how CI and
production should configure the apps.

**Shared package is compiled.** `packages/shared` builds to `dist` because the API runs plain JavaScript
in Node. Turborepo builds it before anything that depends on it, and `pnpm dev` rebuilds it on change.

**One schema per form.** The Zod schemas in `packages/shared` validate a form in the app and again in the
API, so both show the same French messages.

**Sessions in the database.** The app keeps a random token in the secure storage of the phone, and the API
stores only its hash. Refusing an account therefore logs it out immediately.

**Money in millimes.** Every amount is a whole number of millimes (1 DT = 1000), in the database and in
the API. Only the screens convert, with `formatMoney` and `parseMoney`. A `null` price means "à définir".

**The API starts without a database.** `GET /health` then returns 503, and the API recovers by itself
when PostgreSQL is back.

**Compose files.** `docker-compose.yml` defines the service. `docker-compose.override.yml` adds shared
development settings (slow query logging) and is merged automatically.
