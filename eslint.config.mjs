import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    // aurorastudios.shop es HTML estático (npm run web): las reglas de Next no van con él.
    files: ["web/**"],
    rules: { "@next/next/no-head-element": "off", "@next/next/no-sync-scripts": "off", "@next/next/no-img-element": "off" },
  },
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    // La copia de la web que Capacitor mete en cada app.
    "android/**",
    "ios/**",
    // La web ya construida.
    "web/sitio/**",
    "web/vista/**",
  ]),
]);

export default eslintConfig;
