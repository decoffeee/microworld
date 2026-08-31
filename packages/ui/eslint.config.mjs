import base from "../../eslint.config.mjs";

export default [
  ...base,
  {
    // @peppermint/ui is the wrapper — it is the one place allowed to reach
    // into @mantine/* directly. Everywhere else the base rule stands.
    files: ["src/**/*.{ts,tsx}"],
    rules: {
      "no-restricted-imports": "off",
    },
  },
];
