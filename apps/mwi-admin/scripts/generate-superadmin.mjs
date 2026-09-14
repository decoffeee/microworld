/**
 * Derives the superadmin-only permission keys from the committed registry
 * export, and writes them as a TypeScript module.
 *
 * ## Why this is a build step and not an import
 *
 * `inventory` §3 and `core` §4 both say the same thing: the superadmin-only set
 * is **discoverable from `registry_export.json`'s `requires_superadmin` field**,
 * and an admin portal *"should read it rather than hardcode the list"*. That is
 * the rule this script obeys.
 *
 * It obeys it at build time rather than at runtime because the export is
 * **112 KB of JSON for eight strings**. Importing it into `lib/superadmin.ts`
 * would put all 130 endpoint records, their descriptions and their dependency
 * edges into the browser bundle — tree-shaking cannot help, because the filter
 * runs at module scope over the whole array.
 *
 * So the list is still *derived from the registry*, never authored: nobody types
 * a permission key, and a backend change that adds a ninth superadmin delete
 * lands here by re-running this script, not by editing a constant.
 *
 * ## Running it
 *
 *   pnpm --filter mwi-admin generate:superadmin
 *
 * Run it whenever `docs/backend/_project/registry_export.json` is re-copied
 * (see `docs/backend/_project/INTAKE.md`). `check-types` will not catch a stale
 * output — the generated file stays valid TypeScript — which is why the intake
 * checklist names it.
 */

import { readFileSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const app = resolve(here, "..");

const SOURCE = resolve(app, "docs/backend/_project/registry_export.json");
const TARGET = resolve(app, "config/superadmin.generated.ts");

const registry = JSON.parse(readFileSync(SOURCE, "utf8"));

if (!Array.isArray(registry.endpoints)) {
  throw new Error(
    `${SOURCE} has no \`endpoints\` array — the export format changed. ` +
      `Read it before changing this script.`,
  );
}

const keys = registry.endpoints
  .filter((endpoint) => endpoint.requires_superadmin === true)
  .map((endpoint) => endpoint.permission_key)
  .sort();

if (keys.length === 0) {
  // Not a silent pass. An empty set would make every gated control visible to
  // every admin, which is the exact failure the gate exists to prevent — and it
  // is far more likely to mean "the field was renamed" than "the backend
  // reserved nothing".
  throw new Error(
    `No endpoint in ${SOURCE} carries \`requires_superadmin: true\`. ` +
      `Either the field was renamed or the wrong file was copied — refusing to ` +
      `generate an empty gate.`,
  );
}

const body = `/**
 * GENERATED FILE — do not edit.
 *
 * Written by \`scripts/generate-superadmin.mjs\` from
 * \`docs/backend/_project/registry_export.json\` (schema ${registry.schema_version},
 * ${registry.endpoint_count} endpoints). Re-run after re-copying the registry:
 *
 *   pnpm --filter mwi-admin generate:superadmin
 *
 * These are every endpoint whose \`requires_superadmin\` is true. An \`admin\`
 * receives 403 from each, and per \`inventory\` §3 *"should not be shown the
 * control at all"* — which is what \`lib/superadmin.ts\` enforces.
 */

export const SUPERADMIN_PERMISSION_KEYS = [
${keys.map((key) => `  "${key}",`).join("\n")}
] as const;

export type SuperadminPermissionKey = (typeof SUPERADMIN_PERMISSION_KEYS)[number];
`;

writeFileSync(TARGET, body, "utf8");
console.log(
  `config/superadmin.generated.ts — ${keys.length} superadmin-only permission keys`,
);
