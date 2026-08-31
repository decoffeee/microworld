# Imports, Barrels & Module Boundaries

## Import order

Five groups, each separated by a blank line, in this order:

```ts
import { useState } from "react"; // 1. React / Next.js
import { useQuery } from "@tanstack/react-query"; // 2. third-party
import { Button, Stack } from "@peppermint/ui"; // 3. @peppermint/*
import { grantApi } from "@/modules/grants/api"; // 4. app aliases (@/*)
import type { GrantRowProps } from "./GrantRow.types"; // 5. relative
```

Prettier does not sort imports — this is on you and on review.

## Barrel chains

**Packages use three levels.** Component → group → package root:

```
src/feedback/ModuleErrorBoundary/index.ts   →  exports the component + its types
src/feedback/index.ts                       →  export * from "./ModuleErrorBoundary/index.js"
src/index.ts                                →  export * from "./feedback/index.js"
```

Nothing is public unless it reaches `src/index.ts`. A component exported from its
own folder but not the root barrel is package-internal — which is a legitimate
thing to want.

**Apps use two levels.** Component → module or layout group. There is no app-wide
public API to maintain, so the third level would be ceremony.

## Why `.js` extensions

Relative imports inside a package carry an explicit `.js` extension, even though
the file on disk is `.ts`:

```ts
export * from "./components/index.js"; // ✅
export * from "./components"; // ❌ compile error
```

The extension refers to the _emitted_ file. `tsconfig.base.json` sets
`moduleResolution: "NodeNext"`, which enforces this. Under the looser `Bundler`
setting the second form compiles fine and then fails at runtime for anything that
is not a bundler — see [decision 2](../architecture/decisions.md#2-moduleresolution-nodenext-not-bundler).

This applies only to relative specifiers. Bare package imports
(`@peppermint/ui`, `axios`) are resolved through `exports` maps and take no
extension.

## Boundaries the tooling enforces

**No direct `@mantine/*` imports.** The shared ESLint config has a
`no-restricted-imports` rule. `@peppermint/ui` switches it off for itself — it is
the wrapper — and nowhere else may. If `@peppermint/ui` does not re-export what
you need, add it to the wrapper first.

**No `apps/` imports from `packages/`.** Not currently machine-enforced; it is a
review item and a rule in CLAUDE.md.

**Subpath exports are opt-in on purpose.** Charts, editor, carousel,
code-highlight, dropzone, and icons are not in the main barrel:

```ts
import { AreaChart } from "@peppermint/ui/charts"; // ✅
import { AreaChart } from "@peppermint/ui"; // ❌ not exported
```

Each subpath has a matching stylesheet — import both, in the route that uses them:

```ts
import "@peppermint/ui/styles/charts.css";
```

`icons` is the exception: no stylesheet, because Phosphor renders inline SVG.

```ts
import { House } from "@peppermint/ui/icons"; // ✅
import { House } from "@phosphor-icons/react"; // ❌ bypasses the wrapper
```

## Adding an export to a package

1. Export from the component's own `index.ts`.
2. Add to the group barrel.
3. Add to `src/index.ts` if it is public API.
4. Write `packages/<pkg>/docs/<Name>.md` and `usage-doc/<pkg>/<Name>.md`.

Steps 1–3 without step 4 is an incomplete change — the doc lifecycle table in
CLAUDE.md treats them as one unit.
