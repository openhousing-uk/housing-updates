import js from "@eslint/js";
import tseslint from "typescript-eslint";

export default tseslint.config(
  { ignores: ["**/node_modules/**", "**/dist/**", "coverage/**", "_site/**", "vendor/**", "test-results/**", "playwright-report/**"] },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    rules: {
      "@typescript-eslint/no-unused-vars": ["error", { argsIgnorePattern: "^_", varsIgnorePattern: "^_" }],
      "@typescript-eslint/no-non-null-assertion": "off",
      "no-console": "error",
    },
  },
  { files: ["scripts/**"], rules: { "no-console": "off" } },
  {
    // The planner is pure (CLAUDE.md): no clock reads, no I/O. scripts/check-packages.ts checks this too.
    files: ["packages/*/src/**/*.ts"],
    ignores: ["packages/*/src/**/*.test.ts"],
    rules: {
      "no-restricted-syntax": [
        "error",
        { selector: "NewExpression[callee.name='Date'][arguments.length=0]", message: "The planner is pure: pass the current time in." },
        { selector: "CallExpression[callee.object.name='Date'][callee.property.name='now']", message: "The planner is pure: pass the current time in." },
      ],
      "no-restricted-imports": ["error", { patterns: [{ group: ["node:*", "fs", "path", "http", "https"], message: "Packages can't read files or use the network." }] }],
    },
  },
);
