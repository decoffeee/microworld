# Decision Log

Choices made while setting the repo up, with the reasoning that produced them.
Recorded so a future change reverses them deliberately rather than by accident.

Each entry: what was decided, why, and what would justify revisiting it.

---

## 1. Shared build config lives at the repo root, not in `@peppermint/config`

`tsconfig.base.json` and `eslint.config.mjs` sit at the root.

**Why.** `@peppermint/config` is reserved and must stay empty per CLAUDE.md. A
config package also has a bootstrap ordering problem — it must build before it
can lint anything, including itself.

**Revisit if** the reserved-package rule is lifted _and_ config grows beyond two
files.

---

## 2. `moduleResolution: "NodeNext"`, not `"Bundler"`

**Why.** Under `Bundler`, TypeScript accepts `export * from "./components"` and
emits that specifier verbatim. Node cannot resolve a directory import in ESM, so
`dist/index.js` throws `ERR_UNSUPPORTED_DIR_IMPORT` for any consumer that is not
a bundler. This was not theoretical — it was caught by a smoke test during setup,
after `build`, `check-types`, and `lint` had all passed clean.

`NodeNext` rejects the extensionless specifier at compile time, so the compiler
enforces what would otherwise be a convention nobody remembers.

The cost is real but small: relative imports inside a package carry a `.js`
extension even though the source file is `.ts`. That is standard ESM.

**Revisit if** the packages move to a bundler (tsup, rollup) that rewrites
specifiers on output.

---

## 3. Packages compile with plain `tsc`, no bundler

**Why.** These packages are consumed only inside this monorepo, by Next.js apps
that do their own bundling and tree-shaking. A bundler in each package would add
a build step, a config file, and a source-map layer for no gain.

**Revisit if** a package is ever published to a registry for outside consumers,
or if a package needs to ship CSS-in-JS or asset imports that `tsc` cannot emit.

---

## 4. Mantine stylesheets are re-exported by `@peppermint/ui`, not imported from `@mantine/*`

Apps write `import "@peppermint/ui/styles.css"`, never `@mantine/core/styles.css`.

**Why.** CLAUDE.md's rule is that `@mantine/*` never appears in an import outside
`@peppermint/ui`. A stylesheet import is still an import — leaving CSS as the one
exception would put Mantine's version and package names back into every app.

Heavy domains get their own stylesheet at `@peppermint/ui/styles/<domain>.css`,
matching the opt-in JS subpath, so a route that never draws a chart never loads
chart CSS.

**Amended when `AppWrapper` was built.** The base stylesheet is no longer the
app's responsibility — `AppWrapper` self-imports `@peppermint/ui/styles.css`
through the package's own `exports` map, so mounting the provider tree styles the
app. The original contract failed silently: an app that forgot the line rendered
unstyled with no error naming the omission.

`styles.css` remains the single list of base stylesheets. Per-domain sheets are
unchanged — still imported by the route that uses the matching subpath.

Three costs, all accepted: `tsc` needs an ambient `declare module "*.css"`
(`src/css.d.ts`); plain Node can no longer import the package without a CSS stub
loader (see [verification](../guides/verification.md#smoke-test)); and
`sideEffects: ["*.css"]` in `package.json` must stay, or a bundler will
tree-shake the import away.

---

## 5. `@peppermint/ui` re-exports Mantine wholesale (`export *`)

The main barrel is `export *` from core, hooks, dates, form, notifications,
modals, and spotlight — roughly 650 exports.

**Why.** The alternative — an explicit allow-list — means every new Mantine
component needs a barrel edit before anyone can use it, and the list rots. The
wrapper's job here is enforcing a _boundary_, so that first-party components and
prop-level overrides have somewhere to live later.

**Consequence to watch.** `export *` silently drops a name exported by two
sources. If a Mantine release introduces a collision, the name disappears rather
than erroring. The smoke test in
[verification](../guides/verification.md#smoke-test) exists to catch that.

---

## 6. Heavy Mantine domains are subpath exports, not barrel exports

`charts`, `editor`, `carousel`, `code-highlight`, `dropzone` are reachable only
at `@peppermint/ui/<domain>`.

**Why.** Each drags a large transitive dependency — Recharts, TipTap, Embla. In
the main barrel, one `import { Button }` would pull all of them into the module
graph. As separate entry points, only the route that imports them pays.

---

## 7. `ListParams` uses an explicit `filters` bag

`createResourceApi`'s list params expose `filters?: Record<string, unknown>`
rather than an index signature on the interface itself.

**Why.** The repo's anti-pattern gate blocks `extends Record<string, unknown>` on
interfaces, and the explicit bag is genuinely clearer: `{ page, filters: { status } }`
distinguishes framework params from resource params at the call site. Both are
flattened into the query string before the request goes out.

---

## 8. Mutation callbacks forward arguments by spread

`useAppMutation` wraps `onSuccess` / `onError` with `(...args) => onSuccess?.(...args)`.

**Why.** React Query 5.100+ passes four arguments to mutation callbacks; earlier
5.x passed three. A fixed parameter list broke the build on upgrade and would
silently drop an argument if it were merely widened. Spread forwarding is
immune to the signature changing again.

---

## 9. TypeScript is held at 6.0.3, not the latest 7.0.2

**Why.** `typescript-eslint` 8.66.0 — its newest release — refuses to load under
TypeScript 7:

```
Error: typescript-eslint does not support TS 7.0.
```

It is a hard throw at plugin load, not a warning, so ESLint does not run at all —
in any package. That costs the rules CLAUDE.md depends on: `no-explicit-any`,
`consistent-type-imports`, `ban-ts-comment`.

TypeScript 6.0.3 is the newest release inside typescript-eslint's supported peer
range (`>=4.8.4 <6.1.0`). Build and typecheck both pass identically on 7.0.2 —
the compiler is not the problem, the lint integration is.

**Revisit when** typescript-eslint ships TS 7 support:
[typescript-eslint#10940](https://github.com/typescript-eslint/typescript-eslint/issues/10940).
The upgrade should then be a one-line version bump.

---

## 10. ESLint is held at 9.39.5, not the latest 10.8.0

**Why.** `eslint-plugin-react` 7.37.5 — its newest release — crashes on ESLint 10:

```
TypeError: Error while loading rule 'react/display-name':
contextOrFilename.getFilename is not a function
```

Its declared peer range stops at `^9.7`, and no stable release supports ESLint 10.

The alternative was dropping the plugin. `eslint-plugin-react-hooks` 7.1.1 _does_
support ESLint 10, so the hook rules would have survived — but the JSX
correctness rules (`jsx-key`, `no-duplicate-props`, `display-name`) would not, and
those catch real bugs that TypeScript cannot see.

**Revisit when** eslint-plugin-react ships an ESLint 10 release. Bump `eslint` and
`@eslint/js` together — they are versioned in lockstep.

---

## A note on both pins

They are the only two dependencies in the repo not at latest, and both are
tooling rather than runtime. Neither affects what ships. Both are the _newest
version that keeps the toolchain working_, which is the standing rule here:
prefer latest, but never at the cost of turning a check off.

`pnpm install` completes with no peer-dependency warnings at these versions — an
install that warns is the signal that one of these pins needs revisiting.
