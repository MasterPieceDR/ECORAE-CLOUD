import globals from 'globals';
import reactHooks from 'eslint-plugin-react-hooks';
export default [{ files: ['src/**/*.{js,jsx}'], plugins: { 'react-hooks': reactHooks }, languageOptions: { ecmaVersion: 'latest', sourceType: 'module', parserOptions: { ecmaFeatures: { jsx: true } }, globals: { ...globals.browser, ...globals.es2021 } }, rules: { 'no-undef': 'error', 'no-unreachable': 'error', 'no-duplicate-case': 'error' } }];
