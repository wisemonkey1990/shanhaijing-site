import js from '@eslint/js';
import globals from 'globals';

export default [
  { ignores: ['dist/**', 'node_modules/**'] },
  js.configs.recommended,
  { files: ['scripts/**/*.mjs', 'src/**/*.mjs', 'tests/**/*.js'], languageOptions: { ecmaVersion: 'latest', sourceType: 'module', globals: globals.node } },
  { files: ['src/worker.js'], languageOptions: { ecmaVersion: 'latest', sourceType: 'module', globals: globals.serviceworker } },
  { files: ['public/app.js'], languageOptions: { ecmaVersion: 'latest', sourceType: 'script', globals: globals.browser } },
];
