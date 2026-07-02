import nextPlugin from "@next/eslint-plugin-next";

// Flat config using the Next plugin directly (avoids the FlatCompat +
// eslint-config-next circular-reference bug on ESLint 9).
const eslintConfig = [
  {
    ignores: [".next/**", "node_modules/**"],
  },
  {
    plugins: {
      "@next/next": nextPlugin,
    },
    rules: {
      ...nextPlugin.configs.recommended.rules,
      ...nextPlugin.configs["core-web-vitals"].rules,
    },
  },
];

export default eslintConfig;
