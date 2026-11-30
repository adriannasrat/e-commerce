import js from "@eslint/js";
import { defineConfig } from "eslint/config";
import reactHooks from "eslint-plugin-react-hooks";
import globals from "globals";
import tseslint from "typescript-eslint";

// Lints the whole project: the storefront, the API, the end-to-end tests and
// the scripts. The hook rules match what Create React App enforced.
export default defineConfig([
  {
    ignores: ["dist/", "public/", "design-references/", "playwright-report/", "test-results/"],
  },
  {
    files: ["src/**/*.{js,jsx,ts,tsx}"],
    extends: [js.configs.recommended],
    languageOptions: {
      ecmaVersion: "latest",
      sourceType: "module",
      globals: globals.browser,
      parserOptions: { ecmaFeatures: { jsx: true } },
    },
    plugins: { "react-hooks": reactHooks },
    rules: {
      "react-hooks/rules-of-hooks": "error",
      "react-hooks/exhaustive-deps": "warn",
    },
  },
  {
    files: ["src/**/*.{ts,tsx}"],
    extends: [tseslint.configs.recommended],
  },
  {
    files: ["src/**/*.test.{js,jsx,ts,tsx}", "src/setupTests.js"],
    languageOptions: { globals: globals.vitest },
  },
  {
    // The API and the scripts run on Node as CommonJS.
    files: ["backend/**/*.js", "api/**/*.js", "scripts/**/*.js", "e2e/**/*.js"],
    extends: [js.configs.recommended],
    languageOptions: { ecmaVersion: "latest", sourceType: "commonjs", globals: globals.node },
  },
  {
    files: ["e2e/**/*.ts", "playwright.config.ts", "vite.config.mjs", "eslint.config.mjs"],
    extends: [js.configs.recommended, tseslint.configs.recommended],
    languageOptions: { ecmaVersion: "latest", sourceType: "module", globals: globals.node },
  },
]);
