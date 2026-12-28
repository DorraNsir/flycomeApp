import { defineConfig, globalIgnores } from 'eslint/config';
import tseslint from 'typescript-eslint';

import base from './base.js';

/** NestJS: adds type-aware rules, notably no-floating-promises. */
export default defineConfig([
  globalIgnores(['src/generated/**']),
  base,
  {
    files: ['**/*.ts'],
    extends: [tseslint.configs.recommendedTypeCheckedOnly],
    languageOptions: {
      parserOptions: { projectService: true },
    },
  },
]);
