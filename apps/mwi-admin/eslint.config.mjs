// Next 16 ships the flat config on the root export. There is no "/flat"
// subpath — importing one fails with ERR_PACKAGE_PATH_NOT_EXPORTED.
import next from "eslint-config-next/core-web-vitals";

import base from "../../eslint.config.mjs";

const APP_SOURCE = [
  "app/**/*.{ts,tsx}",
  "layouts/**/*.{ts,tsx}",
  "modules/**/*.{ts,tsx}",
  "components/**/*.{ts,tsx}",
  "config/**/*.{ts,tsx}",
  "context/**/*.{ts,tsx}",
  "stores/**/*.{ts,tsx}",
  "lib/**/*.{ts,tsx}",
];

const config = [
  ...base,
  ...next,
  {
    files: APP_SOURCE,
    rules: {
      // App code must not reach past @peppermint/ui into Mantine, and must not
      // import the api-client factory directly — @/lib/api owns that call.
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              group: ["@mantine/*"],
              message:
                "Import Mantine through @peppermint/ui, never from @mantine/* directly.",
            },
            {
              group: ["@peppermint/api-client"],
              message:
                "Import the configured Axios instance from @/lib/api. Importing the package directly bypasses the base URL, auth headers, and refresh flow.",
            },
          ],
        },
      ],
    },
  },
  {
    // @/lib/api is the one place allowed to call configureApiClient.
    files: ["lib/api.ts"],
    rules: { "no-restricted-imports": "off" },
  },
  {
    // `no-head-element` is a Pages Router rule: it points at `next/head`, which
    // does not exist in the App Router. A root layout renders the real `<head>`
    // element, and `<ColorSchemeScript />` has to live inside it.
    files: ["layouts/**/*.tsx"],
    rules: { "@next/next/no-head-element": "off" },
  },
];

export default config;
