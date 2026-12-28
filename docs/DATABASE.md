# Database

Every developer runs their own PostgreSQL 18 container with their own data. What the team shares, through
Git, is the image, the configuration and the migration history. Data is never shared.

| Shared in Git                              | Local to each machine              |
| ------------------------------------------ | ---------------------------------- |
| `docker-compose.yml` and the override file | `.env`                             |
| `.env.example`                             | The `flycome_postgres_data` volume |
| `apps/api/prisma/schema.prisma`            | The rows in your tables            |
| `apps/api/prisma/migrations/`              | The generated Prisma client        |

## Commands

```bash
pnpm db:up        # start and wait until healthy
pnpm db:down      # stop, keep the data
pnpm db:logs      # follow the logs
pnpm db:studio    # browse the data
docker compose exec postgres sh -c 'psql -U "$POSTGRES_USER" "$POSTGRES_DB"'
```

> **Do not run `docker compose down -v`.** The `-v` deletes the volume and all your local data.
> `docker compose down` without `-v` is safe.

## Creating a migration

1. Pull `main` and run `pnpm db:deploy`, so you start from the latest history.
2. Edit `apps/api/prisma/schema.prisma`.
3. Create and apply the migration:

   ```bash
   pnpm db:migrate --name add_users_table
   ```

4. Read the SQL in `apps/api/prisma/migrations/<timestamp>_add_users_table/migration.sql`. Check for
   `DROP` statements and for renames, which Prisma writes as a drop and a create. To edit the SQL before
   it runs, add `--create-only`, edit the file, then run `pnpm db:migrate`.
5. Regenerate the client with `pnpm db:generate`. `pnpm dev` also does this when it starts.
6. Commit the schema, the migration folder and the code that uses them together.

## Receiving migrations

After pulling:

```bash
pnpm db:deploy
pnpm db:generate
```

`db:deploy` only applies pending migrations and never resets data, so it is also the command for staging
and production. `db:migrate` is for development only.

## Rules

- **Never edit or delete a migration that is merged.** Fix mistakes with a new migration.
- Never change the schema by hand in Studio or `psql`. Other developers will not get the change.
- `prisma db push` skips the migration history, so do not use it here.
- Make one migration per logical change and give it a descriptive `snake_case` name.
- For a breaking change on live data, split it: add the new column, move the data, then remove the old
  column in a later release.

## Two branches changed the schema

Suppose another migration was merged while you were working on your branch.

1. Merge or rebase onto `main` and resolve conflicts in `schema.prisma`, keeping both changes.
2. Delete **your own unmerged** migration folder.
3. Reset your local database. Prisma refuses to continue while the database contains a migration that no
   longer exists. This **deletes your local data**, then replays the merged history:

   ```bash
   pnpm --filter api exec prisma migrate reset
   ```

4. Recreate your migration with `pnpm db:migrate --name your_change` and commit it. Its timestamp now
   comes after the merged one.

## What CI checks

CI applies every migration to an empty database, then fails if `schema.prisma` contains a change that has
no migration.

## The first migration

`init` is empty on purpose: there are no models yet. It starts the history, so the workflow above works
from the first real table.
