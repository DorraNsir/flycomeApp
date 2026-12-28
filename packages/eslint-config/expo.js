import expo from 'eslint-config-expo/flat.js';
import prettier from 'eslint-config-prettier/flat';
import { defineConfig, globalIgnores } from 'eslint/config';

import { sharedRules } from './rules.js';

export default defineConfig([
  globalIgnores(['dist/**', '.expo/**', 'ios/**', 'android/**']),
  expo,
  sharedRules,
  prettier,
]);
