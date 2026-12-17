import js from "@eslint/js";
import globals from "globals";
import reactHooks from "eslint-plugin-react-hooks";
import reactRefresh from "eslint-plugin-react-refresh";
import tseslint from "typescript-eslint";

export default tseslint.config(
  {
    ignores: [
      "dist",
      ".output",
      ".vinxi",
      // Generated Supabase client code; do not hand-edit or lint generated output.
      "src/integrations/supabase/types.ts",
      "src/integrations/supabase/previewAuthStorage.ts",
    ],
  },
  {
    extends: [js.configs.recommended, ...tseslint.configs.recommended],
    files: ["**/*.{ts,tsx}"],
    languageOptions: {
      ecmaVersion: 2020,
      globals: globals.browser,
    },
    plugins: {
      "react-hooks": reactHooks,
      "react-refresh": reactRefresh,
    },
    rules: {
      ...reactHooks.configs.recommended.rules,
      "no-restricted-imports": [
        "error",
        {
          paths: [
            {
              name: "server-only",
              message:
                "TanStack Start does not use the Next.js `server-only` package. Rename the module to `*.server.ts` or mark it with `@tanstack/react-start/server-only`.",
            },
          ],
        },
      ],
      "react-refresh/only-export-components": ["warn", { allowConstantExport: true }],
      "@typescript-eslint/no-unused-vars": "off",
    },
  },
  {
    // Transitional debt: these existing Supabase adapter boundaries need typed query-builder
    // interfaces before no-explicit-any can be enforced as an error in these modules.
    // Keep the rule visible as warnings; do not spread this exception to new files.
    files: [
      "src/lib/agents.functions.ts",
      "src/lib/agents.server.ts",
      "src/lib/docs.functions.ts",
      "src/lib/knowledge.server.ts",
      "src/lib/nlp.server.ts",
      "src/lib/omniflow.functions.ts",
      "src/lib/tasks.functions.ts",
      "src/routes/api/public/agents/run.ts",
    ],
    rules: {
      "@typescript-eslint/no-explicit-any": "warn",
    },
  },
);
