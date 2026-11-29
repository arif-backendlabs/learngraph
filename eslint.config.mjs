import { defineConfig, globalIgnores } from "eslint/config";
import next from "@next/eslint-plugin-next";
import reactHooks from "eslint-plugin-react-hooks";
import tseslint from "typescript-eslint";

export default defineConfig([
  ...tseslint.configs.recommended.map((config) => ({ ...config, files: ["**/*.{ts,tsx,mts}"] })),
  {
    files: ["src/**/*.{ts,tsx}"],
    plugins: { "@next/next": next, "react-hooks": reactHooks },
    rules: { ...next.configs["core-web-vitals"].rules, ...reactHooks.configs.recommended.rules },
  },
  globalIgnores([".next/**", ".local/**", "next-env.d.ts", "coverage/**", "test-results/**", "playwright-report/**"]),
]);
