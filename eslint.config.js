// https://docs.expo.dev/guides/using-eslint/
const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');
const eslintPluginPrettierRecommended = require('eslint-plugin-prettier/recommended');

module.exports = defineConfig([
  expoConfig,
  // Formatting is checked as part of lint: `npm run format` fixes it.
  eslintPluginPrettierRecommended,
  {
    ignores: ['dist/*', 'coverage/*'],
  },
]);
