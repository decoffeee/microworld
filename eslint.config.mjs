import js from "@eslint/js";
import prettier from "eslint-config-prettier";
import react from "eslint-plugin-react";
import reactHooks from "eslint-plugin-react-hooks";
import globals from "globals";
import tseslint from "typescript-eslint";

/**
 * Shared flat config for every workspace package.
 *
 * Packages consume it with:
 *   import base from "../../eslint.config.mjs";
 *   export default base;
 *
 * Package-local rules are appended to that array, never edited here.
 */
export default tseslint.config(
  {
    ignores: ["**/dist/**", "**/.next/**", "**/node_modules/**", "**/*.d.ts"],
  },

  js.configs.recommended,
  ...tseslint.configs.recommended,

  {
    files: ["**/*.{ts,tsx,js,jsx,mjs}"],
    languageOptions: {
      ecmaVersion: 2023,
      globals: { ...globals.browser, ...globals.node },
      parserOptions: {
        ecmaFeatures: { jsx: true },
      },
    },
    plugins: {
      react,
      "react-hooks": reactHooks,
    },
    settings: {
      react: { version: "detect" },
    },
    rules: {
      ...react.configs.flat.recommended.rules,
      ...reactHooks.configs.recommended.rules,

      // The JSX transform makes the React import unnecessary.
      "react/react-in-jsx-scope": "off",
      "react/prop-types": "off",

      // CLAUDE.md: never import Mantine directly outside @peppermint/ui.
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              group: ["@mantine/*"],
              message:
                "Import Mantine through @peppermint/ui (or its subpath exports), never from @mantine/* directly.",
            },
          ],
        },
      ],
    },
  },

  {
    // TypeScript-only rules. Scoped to .ts/.tsx because they need the TS parser:
    // applied to a .mjs config file linted by another parser (as
    // eslint-config-next installs for JS), `consistent-type-imports` throws
    // "detected a parser other than @typescript-eslint/parser" and aborts the run.
    files: ["**/*.{ts,tsx}"],
    rules: {
      // STANDARDS.md: no `any`, no unexplained suppressions.
      "@typescript-eslint/no-explicit-any": "error",
      "@typescript-eslint/ban-ts-comment": [
        "error",
        {
          "ts-ignore": "allow-with-description",
          "ts-expect-error": "allow-with-description",
        },
      ],
      "@typescript-eslint/consistent-type-imports": [
        "error",
        { prefer: "type-imports", fixStyle: "inline-type-imports" },
      ],
      "@typescript-eslint/no-unused-vars": [
        "error",
        { argsIgnorePattern: "^_", varsIgnorePattern: "^_" },
      ],
    },
  },

  prettier,
);
