import { existsSync } from 'node:fs';
import { resolve } from 'node:path';

import type { NextConfig } from 'next';

// Next.js only reads .env files from its own folder; the project keeps a single one at the root.
// Variables that are already set (CI, production) win.
const envFile = resolve(import.meta.dirname, '../../.env');
if (existsSync(envFile)) process.loadEnvFile(envFile);

const nextConfig: NextConfig = {};

export default nextConfig;
