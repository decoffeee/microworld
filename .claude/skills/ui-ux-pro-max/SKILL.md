---
name: ui-ux-pro-max
description: >-
  Creative design intelligence for Peppermint admin work. Searches a local
  dataset of styles, moods, font pairings, palettes, UX guidelines, Phosphor
  icons and chart types, then translates every result into this repo's
  framework — Next.js 16 App Router, React 19, Mantine 9 via @peppermint/ui,
  the @peppermint/admin shells and primitives, Phosphor via @peppermint/ui/icons.
  Output is a confirmed "visual direction brief" in Mantine theme terms — never
  raw CSS, hex, GSAP, or a third-party component. Run it for TIER 2 work (per
  the CLAUDE.md Task Sizing Gate) when a new app, module, or signature surface
  needs a visual direction that apps/<app>/docs/design/ does not already answer,
  or when the user asks by name for a mood, style, or "make it feel like X" pass
  on Tier 1 visual work; it feeds /design-decisions Phase 1 "tone".
  Do NOT run for: Tier 0; anything an existing design-system.md already decides;
  landing, marketing, or native-mobile UI; choosing a shell or component (the
  builder's job); writing tokens or files to disk (--persist is banned —
  /sync-design <app> is the only writer).
  This skill OWNS the creative search and the engine-to-Mantine translation; it
  DEFERS admin doctrine to .claude/DESIGN.md, token ownership to /sync-design and
  apps/<app>/docs/design/, page/field/column decisions to /design-decisions,
  forms to /form-builder, and the audit to /design-check + /verify.
model: opus
---

# UI/UX Pro Max (Peppermint-scoped)

The engine is the upstream `ui-ux-pro-max` dataset plus a stdlib-only BM25 search: 79 styles, 74 font
pairings, 192 palette profiles, 119 UX guidelines, 105 Phosphor icons, 25 chart types, and now a
`peppermint` stack that encodes this repo's real constraints. Here it is **read-only and
translate-only**: it searches, reasons, and proposes; it never writes tokens, files, or code. Its job
is to turn a vague visual ask ("make the dashboard feel sharper") into a confirmed brief the
pipeline can consume — creative in the search, strict in the rendering.

Where it sits:

```
ui-ux-pro-max  →  /sync-design <app>  →  design-decisions  →  tuner  →  build  →  design-check
(search+translate) (writes tokens/docs)   (pages, fields, cols)                    (/visual-review on request)
```

When `apps/<app>/docs/design/` already exists, this skill runs only for a _new_ signature surface
and feeds `design-decisions` Phase 1 "tone". If those docs already answer the question, stop and
read them instead.

**Division of authority — do not blur these:**

- **`.claude/DESIGN.md`** owns the admin doctrine: the decision ladder, state ≠ action, status =
  words + color + position, page patterns A–F, the output contract. Cite it; never re-derive it.
- **`/sync-design <app>` + `apps/<app>/docs/design/*`** own every token and theme value
  (zero-invention rule in `.claude/skills/mint-design-sync/SKILL.md`). This skill _proposes_; it
  never writes.
- **`/design-decisions`** owns what pages, fields, and columns exist; **`/form-builder`** owns
  forms; **`mint-module-builder`** owns build mechanics.
- **`/design-check` + `/verify`** own the audit. `references/pro-rules.md` is native-mobile scoped
  and is not the gate here.
- **This skill** owns the creative search (style, mood, type, color relationships, icon, chart type,
  UX guideline), the engine→Peppermint translation (`references/peppermint.md`), and the visual
  direction brief.

---

## Running the engine

Repo-root-relative, always (`${CLAUDE_PLUGIN_ROOT}` is unset in a project install; the scripts
resolve their data via `__file__`; Python 3, no dependencies):

```bash
python3 .claude/skills/ui-ux-pro-max/scripts/search.py "<query>" --domain <domain> [-n 3]
python3 .claude/skills/ui-ux-pro-max/scripts/search.py "<query>" --stack peppermint
python3 .claude/skills/ui-ux-pro-max/scripts/search.py "<query>" --design-system --variance 2 --motion 1 --density 8
```

- **Banned flags:** `--persist`, `--output-dir`, `--force`, `--page`. They write
  `design-system/<slug>/MASTER.md` with raw CSS into the project; nothing here reads it.
- `--stack` is silently ignored in `--design-system` mode (`scripts/search.py:123-126`) — run the
  stack query separately.
- One dominant intent per query, 2–5 meaningful terms. Zero results → retry once narrower or with
  an explicit `--domain`; if still empty, say so and label any fallback as a default, not a match.

### Scope — what each mode is for here

| Mode / domain            | Admin use                                                    | Read from it                                           |
| ------------------------ | ------------------------------------------------------------ | ------------------------------------------------------ |
| `--stack peppermint`     | The repo's framework rules, searchable                       | Everything — it is the build contract                  |
| `--domain style`         | Mood and direction vocabulary                                | Keywords, best-for, mode support, effects (as ideas)   |
| `--domain typography`    | Pairing _role_ and mood                                      | Heading/body roles → `next/font` + theme keys          |
| `--domain color`         | Palette _relationships_ only                                 | Which roles exist and how they relate; never the hexes |
| `--domain ux`            | 119 guidelines; a11y, forms, feedback, content rows apply    | Do / Don't; cite `DESIGN.md` first when they overlap   |
| `--domain icons`         | Phosphor-native, maps to the curated barrel                  | Icon name, semantic role, allowed contexts             |
| `--domain chart`         | Chart _type_ for a data shape                                | Best type, when not to use; ignore the library column  |
| `--domain react`         | React performance rows, valid under React 19                 | Do / Don't                                             |
| `--domain product`       | Seeding only (see Phase 0)                                   | Primary style words                                    |
| `--design-system`        | A coherent starting direction                                | STYLE, COLOR relationships, TYPOGRAPHY, motion tier    |
| `landing`, `gsap`, `web` | **Out of scope** — Part 5 patterns replace landing; no GSAP  | Nothing                                                |
| Any other `--stack`      | **Out of scope** — generic rows conflict with the repo rules | Nothing                                                |

From `--design-system` output, **discard on sight**: the PATTERN block (it is always a landing
pattern with a marketing CTA), the `--color-*` variable list, Tailwind/CSS snippets, GSAP, and the
built-in checklist (it recommends Heroicons/Lucide).

### Dials for admin work

Defaults: `--variance 1-4 --motion 1-3 --density 7-9`.

- `--variance ≥ 8` hard-overrides the reasoned style to Brutalism / asymmetric landing layouts.
  A signature surface (dashboard hero moment) may take 5–6 once; a CRUD table never leaves 1–4.
- `--motion > 3` pulls GSAP scroll presets the repo cannot run; `DESIGN.md` §1.7 wants quiet,
  clocked feedback.
- `--density` only rewrites the spacing table — treat it as a hint, not a layout.

---

## Phase 0 — Size and seed

1. Confirm the tier. Tier 0 → not this skill. Tier 1 → only if the user asked for it by name.
2. Read `apps/<app>/docs/design/` if it exists. If it answers the question, stop and use it.
3. Read the app's visual vocabulary (`references/peppermint.md` §4) — the existing identity is a
   hard constraint, not a starting point to replace.
4. **Seed the query — never send "admin dashboard" raw.** The engine routes it to the _Smart
   Home/IoT Dashboard_ profile (Glassmorphism, dark, "Start trial" CTA). Instead:
   - run `--domain product` with an explicit Product Type. Verified hits: `crm client management`,
     `inventory stock management`, `invoice billing`, `status page incident`, `feature flag config`.
     "internal operations tool" returns nothing.
   - prefix the `--design-system` query with that row's Primary Style words, e.g.
     `"crm client management flat swiss minimal admin"`.

## Phase 1 — Direction (the creative part)

This is where the skill earns its keep. Do not skip to translation.

- **Mood first.** `--domain style` with 2–5 terms and one intent ("quiet precise monochrome",
  "warm editorial dense"). Read the keywords and best-for as _ideas_, not instructions. Retry once
  narrower; do not cycle keywords.
- **Type as role.** `--domain typography` gives a pairing mood (heading voice vs body voice, mono
  for figures). Keep the role; drop the Google Fonts URL.
- **The not-machine-made test.** Name the one thing an operator would notice that a default Mantine
  page lacks. If you cannot name it, the direction is not yet a direction.
- **One bold moment.** Exactly one surface earns expressiveness — the dashboard or home, never the
  table. Everything else is deliberately recessive (`DESIGN.md` §1.1).
- **Fidelity by page pattern** (`design-decisions/SKILL.md` §2.5 and its anti-generic guardrails —
  cite, don't restate): A List quiet and dense · B Detail calm hierarchy · C Dashboard the bold
  moment · D Settings clarity · E Review gravity and safety · F Modal minimal.

## Phase 2 — Translate, don't transplant

**Every** engine hex, font, effect, CSS class, px value, or animation is re-expressed before it
appears anywhere, as one of:

1. a Mantine theme key (`colors.<ramp>`, `primaryColor`, `primaryShade`, `spacing`, `radius`,
   `shadows`, `fontFamily`, `headings`);
2. a `@peppermint/*` component or prop (`references/peppermint.md` §1);
3. a CSS-module rule on `var(--mantine-*)` for the one signature surface.

Anything not already in the app theme or a confirmed Mantine default is tagged **NEW TOKEN** — a
proposal for `/sync-design`, never a value you write. The translation tables are in
`references/peppermint.md` §1–§3; the framework rules are searchable with `--stack peppermint`.

## Phase 3 — Visual direction brief (the output contract)

One paragraph of intent: the job, the audience, two or three tone adjectives, the bold moment, and
what stays quiet. Then a table with exactly these columns:

| Decision | Engine source (domain/row) | Peppermint rendering | `DESIGN.md` principle served | File that changes | Tag |
| -------- | -------------------------- | -------------------- | ---------------------------- | ----------------- | --- |

`Tag` is `EXISTING` (cite the theme key or file) or `NEW TOKEN` (goes to `/sync-design`). Zero hex,
px, or CSS class names in the brief.

**Confirm gate — mandatory.** Present the brief and ask with `AskUserQuestion`: 2–3 questions,
each a real fork with a `(Recommended)` first option, mirroring `design-decisions` Phase 1.5. Do not
proceed until answered. Never ask what `CLAUDE.md`, the app `AI.md`, or `DESIGN.md` already state.

## Phase 4 — Hand-off

- `NEW TOKEN` rows → `/sync-design <app>`, with the brief as the guidelines input.
- Page, field, and column consequences → `/design-decisions`.
- Nothing from this skill becomes code directly. The audit is `/design-check` + `/verify`;
  `/visual-review <route>` only when the user asks for it by name.

---

## Common mistakes

- Raw `--design-system "admin dashboard"` — IoT profile, Glassmorphism, dark, landing CTA.
- `--variance ≥ 8` on anything but a signature surface.
- Trusting the engine's library advice: Heroicons, Lucide, GSAP, Chart.js, Recharts, D3, ApexCharts.
- Pasting `--color-*` variables, `.btn-primary` CSS, or a Google Fonts `@import` into a module.
- Recommending `ModalPaper`, `RequireStaff`, or `createListModule` — they do not exist.
- `--persist` in any form.
- Treating `references/pro-rules.md` (native mobile) or the mobile-first / 44 px rows in
  `references/quick-reference.md` as admin rules — see `references/peppermint.md` §3.
- Replacing an app's established identity (mojito-app's bit language) instead of designing within it.

## Before handing off

- [ ] Brief confirmed by the user through the gate.
- [ ] Every row has a Peppermint rendering; no hex, px, or CSS class in the brief.
- [ ] `NEW TOKEN` rows handed to `/sync-design <app>`.
- [ ] One bold moment named; tables and forms left quiet.
- [ ] Motion tier ≤ 3, with a reduced-motion note where any motion is proposed.
- [ ] Handed to `/design-decisions`; audit left to `/design-check` + `/verify`.
