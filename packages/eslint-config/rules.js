/** Team-wide rules applied on top of every preset. */
export const sharedRules = {
  files: ['**/*.ts', '**/*.tsx'],
  rules: {
    '@typescript-eslint/no-unused-vars': [
      'error',
      { argsIgnorePattern: '^_', varsIgnorePattern: '^_', caughtErrorsIgnorePattern: '^_' },
    ],
    '@typescript-eslint/no-explicit-any': 'error',
    eqeqeq: ['error', 'always', { null: 'ignore' }],
  },
};
