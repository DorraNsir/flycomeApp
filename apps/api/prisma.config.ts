import { existsSync } from 'node:fs';
import { resolve } from 'node:path';

import { defineConfig } from 'prisma/config';

// Prisma does not load .env files by itself. Variables that are already set (CI, production) win.
const envFile = resolve(import.meta.dirname, '../../.env');
if (existsSync(envFile)) process.loadEnvFile(envFile);

export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: { path: 'prisma/migrations' },
  // Optional here because `prisma generate` runs without a database, e.g. in a build image.
  datasource: { url: process.env.DATABASE_URL ?? '' },
});
