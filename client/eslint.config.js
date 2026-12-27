import js from '@eslint/js'
import globals from 'globals'
import reactHooks from 'eslint-plugin-react-hooks'
import reactRefresh from 'eslint-plugin-react-refresh'
import { defineConfig, globalIgnores } from 'eslint/config'

export default defineConfig([
  globalIgnores(['dist']),
  {
    files: ['**/*.{js,jsx}'],
    extends: [
      js.configs.recommended,
      reactHooks.configs.flat.recommended,
      reactRefresh.configs.vite,
    ],
    languageOptions: {
      ecmaVersion: 2020,
      globals: globals.browser,
      parserOptions: {
        ecmaVersion: 'latest',
        ecmaFeatures: { jsx: true },
        sourceType: 'module',
      },
    },
    rules: {
      'no-unused-vars': ['error', { varsIgnorePattern: '^[A-Z_]', argsIgnorePattern: '^_' }],
      // This app targets React 18 without the React Compiler. The
      // compiler-era set-state-in-effect rule flags intentional
      // initialization effects (e.g. seeding wizard state when a modal
      // opens); rules-of-hooks/exhaustive-deps stay fully enforced.
      'react-hooks/set-state-in-effect': 'off',
      // react-hook-form's watch() is incompatible with React Compiler
      // memoization; this app does not use the compiler.
      'react-hooks/incompatible-library': 'off',
    },
  },
])
