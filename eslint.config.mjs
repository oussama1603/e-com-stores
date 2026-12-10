// One ESLint config for the whole repository: TypeScript rules everywhere,
// plus the Next.js, React and React Hooks rules for the frontend.
import nextVitals from 'eslint-config-next/core-web-vitals';
import nextTypescript from 'eslint-config-next/typescript';
import { defineConfig, globalIgnores } from 'eslint/config';
import globals from 'globals';
import tseslint from 'typescript-eslint';

const frontendFiles = ['frontend/**/*.{js,jsx,mjs,ts,tsx}'];
const scope = (configs) => configs.map((config) => ({ ...config, files: frontendFiles }));

export default defineConfig([
  globalIgnores([
    '**/node_modules/**',
    '**/dist/**',
    'frontend/.next/**',
    'frontend/out/**',
    'frontend/next-env.d.ts',
    'backend/src/generated/**',
    'backend/uploads/**',
    'coverage/**',
  ]),

  {
    files: ['backend/**/*.ts', 'shared/**/*.ts', '*.{ts,mjs}'],
    extends: [tseslint.configs.recommended],
    languageOptions: { globals: globals.node },
  },

  ...scope(nextVitals),
  ...scope(nextTypescript),
  {
    files: frontendFiles,
    settings: { next: { rootDir: 'frontend/' } },
    rules: {
      // Store images are owner uploads served from upload storage (local or S3, any host),
      // resized when uploaded, so plain <img> is used instead of next/image.
      '@next/next/no-img-element': 'off',
    },
  },

  {
    rules: {
      // Unused values are errors, except ones named with a leading underscore
      // and the rest siblings of a destructured object (used to omit keys).
      '@typescript-eslint/no-unused-vars': [
        'error',
        { argsIgnorePattern: '^_', varsIgnorePattern: '^_', ignoreRestSiblings: true },
      ],
      '@typescript-eslint/consistent-type-imports': ['error', { fixStyle: 'inline-type-imports' }],
    },
  },
]);
