# Verification

Run before every commit, and certainly before calling anything done.

```bash
pnpm format && pnpm check-types && pnpm lint && pnpm build
```

`/verify` runs the full checklist. `STANDARDS.md → Verification & Testing
Standards` is the authority on which categories apply to a given change.

## What each step actually catches

| Step          | Catches                                  | Misses                                   |
| ------------- | ---------------------------------------- | ---------------------------------------- |
| `format`      | style drift                              | everything else                          |
| `check-types` | type errors across the workspace         | anything about runtime module resolution |
| `lint`        | `any`, bad imports, hook-rule violations | type errors, runtime behaviour           |
| `build`       | emit failures                            | whether the emitted output can be loaded |

Note the gap in the last column. All four can pass on a package that throws the
moment anything imports it — which is exactly what happened during setup, and is
why the smoke test below exists.

## Smoke test

Confirms every barrel actually resolves and exports what it claims. Run from a
package that depends on the others:

```bash
cd packages/admin && node --input-type=module -e "
import { registerHooks } from 'node:module';
registerHooks({ load: (u, c, next) => u.endsWith('.css')
  ? { format: 'module', source: 'export default {};', shortCircuit: true }
  : next(u, c) });

const ui = await import('@peppermint/ui');
for (const n of ['Button','MantineProvider','notifications','modals','useDisclosure','useForm','AppWrapper','QueryClientWrapper','NavigationProgress'])
  console.log(n.padEnd(20), typeof ui[n]);
console.log('ui exports:', Object.keys(ui).length);
console.log('charts:', typeof (await import('@peppermint/ui/charts')).AreaChart);
console.log('editor:', typeof (await import('@peppermint/ui/editor')).RichTextEditor);
console.log('admin:', Object.keys(await import('@peppermint/admin')).join(', '));
console.log('api-client:', Object.keys(await import('@peppermint/api-client')).join(', '));
console.log('utils:', Object.keys(await import('@peppermint/utils')).join(', '));
"
```

Run `pnpm build` first — it imports `dist/`, not source.

**The CSS stub loader is required.** `AppWrapper` imports
`@peppermint/ui/styles.css`, and Node has no stylesheet loader — without the hook
the import throws `ERR_UNKNOWN_FILE_EXTENSION` before any export is checked. This
affects plain Node only; bundlers and Vitest handle CSS natively.

Two failure modes it is specifically there for:

**Directory imports.** An extensionless relative specifier compiles but cannot be
resolved by Node. `moduleResolution: "NodeNext"` now blocks this at compile time;
the smoke test is the backstop.

**Silently dropped exports.** `@peppermint/ui` re-exports Mantine with
`export *`. If two Mantine packages ever export the same name, ESM drops it
rather than erroring — the export simply vanishes with no diagnostic. Watch the
`ui exports:` count: it should not fall after a Mantine upgrade, and after adding
a re-exported package it should rise by exactly that package's export count.

Current baseline: **675** — that is 650 from Mantine core/hooks/dates/form/
notifications/modals/spotlight, plus 23 from nprogress, plus `AppWrapper` and
`QueryClientWrapper`.

## After a dependency upgrade

```bash
pnpm update -r --latest    # does NOT touch peerDependencies — bump those by hand
pnpm install
pnpm build && pnpm check-types && pnpm lint
```

Then run the smoke test above.

**Treat a peer-dependency warning from `pnpm install` as a failure.** At the
current versions the install is warning-free, so any warning means a package
moved outside a range something else supports. Two dependencies are deliberately
held back for exactly this reason — TypeScript and ESLint, both one major behind
because the lint plugins do not yet support the newer release. Reasons and
revisit conditions: [decisions 9 and 10](../architecture/decisions.md).

Do not "resolve" a peer warning by upgrading past it. `pnpm` installs anyway
(`strict-peer-dependencies=false`), so the failure surfaces later as a runtime
crash inside a plugin rather than at install time.

## After a Mantine upgrade

1. `pnpm build && pnpm check-types`
2. Run the smoke test and compare the export count against the previous run.
3. Check the Mantine changelog for renamed props — v9 differs from v7 in places
   the compiler cannot see, since most Mantine props are optional.

## UI work

Mechanical checks say nothing about whether a screen is usable. For visual work:

- `/design-check` — full pre-flight design audit
- `/visual-review <route>` — screenshots at multiple breakpoints, light and dark

`gunaso` renders, so both now apply to it.

## Before a PR

`/pre-pr` prepares the branch. One PR per task or feature.
