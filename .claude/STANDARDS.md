# Frontend Agentic Standards

The standards that go beyond `CLAUDE.md`. Read per the Task Sizing Gate: not at all for
Tier 0, the one relevant section for Tier 1, in full for Tier 2. What `CLAUDE.md` already
states (stack, forms engine, state ownership, data fetching, anti-patterns, commit format)
is **not** repeated here — it wins on any disagreement. Standards whose runner does not
exist yet live in `STANDARDS-PARKED.md` and are not read during any tier.

---

### Read-before-write protocol (Tier 1+)

1. `apps/<app>/docs/AI.md`, then the module's `docs/AI.md`.
2. For visual work: `apps/<app>/docs/design/{design-system,motion-system,DESIGN}.md`.
3. Existing components, hooks, stores, and query patterns in the same module; the
   `@peppermint/ui` and `@peppermint/admin` exports before creating new UI.
4. A similar existing module (the reference modules named in
   `.claude/skills/mint-module-builder/reference/`).

Do not create a component, hook, store, util, or visual style until the existing options
have been checked. Missing context → ask; a minor, reversible assumption → note it in the
module's `docs/AI.md`.

---

### Design system enforcement

All visual work must follow the app design system and motion system.

Never introduce one-off visual values unless they are documented and justified.

Avoid:

- raw hex colors
- arbitrary spacing values
- arbitrary border radii
- arbitrary shadows
- arbitrary z-index values
- one-off gradients
- one-off font sizes
- one-off animation durations
- inconsistent icon sizes
- custom layout patterns that duplicate existing ones

Use design tokens, Mantine theme values, and documented app patterns first.

If a new visual decision is genuinely needed, update:

```txt
apps/<app>/docs/design/design-system.md
apps/<app>/docs/design/DESIGN.md
```

If a new motion behavior is added, update:

```txt
apps/<app>/docs/design/motion-system.md
```

---

### Component quality standard

A finished component must be:

- typed with a dedicated `.types.ts` file
- accessible by default
- responsive or explicitly documented as desktop-only
- visually aligned with the design system
- efficient in rendering and state ownership
- documented if reusable or non-trivial
- exported through the correct barrel file
- free of duplicated logic that already exists elsewhere

Components should be composable, not overly abstract.

Do not create reusable components prematurely. Create a reusable component only when:

1. it is used in more than one place, or
2. it represents a stable design-system pattern, or
3. it significantly improves readability of a complex module.

For form-like components, clearly define whether the component is:

- controlled
- uncontrolled
- internally managed

Do not mix these patterns without documenting why.

---

### Required UI states

Every data-driven module or component must handle the full UI lifecycle.

Required states:

- loading
- empty
- error
- success
- disabled
- pending mutation
- permission denied, when applicable
- no search results, when applicable
- offline or failed network state, when applicable

Never build only the happy path.

Loading states should use skeletons when the final layout is known. Use spinners only for small localized actions.

Mutation buttons must clearly show pending state and prevent duplicate submissions.

Errors must be visible, actionable, and not swallowed silently.

---

### Responsive standards

Every module must be checked against desktop, tablet, and mobile widths.

At minimum, consider:

- wide desktop
- standard laptop
- tablet
- mobile

If a feature cannot reasonably support small screens, document the minimum supported width and provide a graceful fallback.

Canvas-heavy, table-heavy, analytics-heavy, or organization-builder screens may use a desktop-first layout, but they must still avoid broken overflow, hidden actions, and unusable controls.

Responsive behavior must be intentional, not accidental.

---

### Accessibility standards

Target WCAG 2.1 AA.

Required accessibility rules:

- Use semantic HTML first.
- Do not use clickable `div`s.
- Icon-only buttons must have accessible labels.
- All interactive elements must be keyboard reachable.
- Focus states must be visible.
- Modals, drawers, popovers, and command menus must handle focus correctly.
- Forms must have labels, descriptions where needed, and field-level error messages.
- Tables must use proper table semantics.
- Color must not be the only way to communicate meaning.
- Motion must respect reduced-motion preferences.
- Destructive actions must be clearly identified and confirm when needed.

Do not add ARIA as a replacement for correct HTML.

---

### Motion standards

Motion should improve clarity, not decorate randomly.

Allowed uses:

- entering and exiting overlays
- revealing nested content
- drag/drop feedback
- state transitions
- focus or selection feedback
- subtle page/module transitions
- skeleton shimmer only when appropriate

Avoid:

- slow animations
- layout-shifting animations
- repeated decorative motion
- animations that block interaction
- different easing styles in the same module
- motion that ignores reduced-motion settings

Any animation longer than 300ms must be justified and must respect reduced motion.

Reusable motion helpers should live in an appropriate utility location and be documented in `motion-system.md`.

---

### Performance standards

Frontend code must be efficient by default.

Required rules:

- Keep `"use client"` boundaries as small as possible.
- Do not convert full pages or layouts into client components unless necessary.
- Avoid unnecessary global state.
- Avoid storing derived data in state.
- Avoid expensive computation inside render.
- Memoize only when it solves a real render problem.
- Virtualize long lists, large tables, and large search results.
- Lazy-load heavy modules, charts, editors, canvas tools, and rarely used dialogs.
- Avoid wrapping large trees in Framer Motion unless needed.
- Avoid unnecessary context updates across large subtrees.
- Do not create new Zustand stores for state that belongs locally, in URL params, or in React Query.

For canvas, organization-tree, kanban, analytics, and dashboard modules, explicitly consider render cost before adding state or animation.

---

### URL and navigation standards

Use URL state when the state should be shareable, restorable, bookmarkable, or browser-navigation friendly.

Common URL-owned state:

- active tab
- search query
- filters
- sort
- pagination
- selected entity
- view mode
- date range

Do not hide important navigation state only in local state when users would expect refresh/back/share to preserve it.

---

### API contract standards

Do not guess backend contracts silently.

When API contracts are available:

- use the real DTO shape
- keep mapping logic outside visual components
- document query keys and mutation behavior

When API contracts are missing:

- create explicit local mock types
- mark mock data clearly
- document assumptions in `docs/api-contracts/`
- avoid spreading invented fields across components
- isolate mock data so it can be replaced cleanly

Components should not directly depend on unstable backend response shapes when a mapper or adapter would make the UI safer.

---

### Forms (delta only)

Engine and wiring: `CLAUDE.md → Forms` and `usage-doc/admin/FormWrapper.md`. Every form
also defines: pending and disabled state, field-level errors, server-error mapping back
to fields where possible, reset/cancel when applicable, duplicate-submit prevention, and
an unsaved-changes guard (`hasDirtCheck`). A complex form gets a short note in the
module's `docs/AI.md` (structure, validation, API assumptions).

---

### Documentation

`docs/AI.md` at the app and module level is the documentation (`.claude/AI-AUTHORING.md`).
Package components additionally carry `packages/<pkg>/docs/<Name>.md` and
`usage-doc/<pkg>/<Name>.md` (`.claude/LIFECYCLE.md`). No per-component, per-utility, or
per-pattern doc files in apps. Code is not complete until the maps are current.

---

### Verification & Testing Standards

> **What blocks vs what advises.** `anti-pattern-gate.sh` (`PreToolUse`) is a hard gate
> for the patterns it detects (`@mantine/*` and `@phosphor-icons/react` imports, `sx=`,
> `useEffect` fetch, inline Axios, logic or `"use client"` in `app/` files,
> `extends Record<string, unknown>` on a row type). It scans only the **incoming snippet**,
> so passing it is not proof the whole change complies. `format-on-write.sh`,
> `design-context.sh`, and `stop-reminder.sh` are advisory. Verification below is still
> required, sized to the change.

> **Risk tiers.** Trivial (docs, copy, a styling-only tweak): `pnpm format` + `pnpm
check-types` if TS changed. Normal (component/module logic, UI states, hooks):
> `pnpm format && pnpm check-types && pnpm lint`. High-risk (shared/package types, API
> boundaries, forms, tables, routing, mutations, auth): Normal plus `pnpm build`, and
> exercise the affected states by hand.

The only runnable scripts are the root `package.json` scripts (`build`, `dev`, `lint`,
`format`, `format:check`, `check-types`) plus native pnpm commands. Do not invent others.

#### 1. Install, build, and environment sanity

Run:

```bash
pnpm install --frozen-lockfile
pnpm build
pnpm dev
```

Checks:

- App installs without dependency errors.
- Production build succeeds.
- No TypeScript, bundler, or route generation errors.
- No broken imports.
- No missing environment variables.
- No client-side use of server-only secrets.
- No hardcoded local URLs like `localhost`, `127.0.0.1`, staging tokens, or test API keys.

---

#### 2. Static quality checks

Run:

```bash
pnpm lint
pnpm check-types
pnpm format:check
```

Also run:

```bash
grep -rE '#[0-9a-fA-F]{3,6}\b' apps/ packages/ --include="*.tsx" --include="*.ts" --include="*.css"
```

Checks:

- ESLint passes.
- TypeScript passes with no `any` abuse unless justified.
- No unused variables, dead components, unused files, or unreachable code.
- No `console` spam except intentional logging.
- No `TODO`, `FIXME`, or temporary hacks left in production paths.
- No duplicated components when an existing shared component could be reused.
- No hardcoded hex colors or arbitrary pixel values — use design tokens only.

---

#### 8. Accessibility (manual — no `test:a11y` script exists)

Run the checklist below by hand (axe DevTools or a Playwright accessibility snapshot when available).

Also test manually with `prefers-reduced-motion` enabled (Chrome DevTools → Rendering → Emulate CSS media → prefers-reduced-motion: reduce). Verify no jarring or fully-disabled animations, as required by the `useReducedMotion()` rule in CLAUDE.md.

Checks:

- All inputs have labels. Buttons have accessible names. Icon-only buttons have `aria-label`.
- Dialogs trap focus. Escape closes overlays. Focus returns to trigger on close.
- Tab order is logical. Keyboard-only users can complete main flows.
- Color contrast meets WCAG 2.1 AA. Color is not the sole communicator.
- Error messages are announced or clearly connected to fields.
- Images have meaningful `alt` or empty `alt=""` when decorative.
- No duplicate IDs. No inaccessible custom dropdowns.
- Tables have proper headers. Page has correct heading structure.
- `prefers-reduced-motion` disables or reduces all animations > 300ms.

---

#### 9. Responsive design tests

Test at: 320px · 375px · 390px · 430px · 768px · 1024px · 1280px · 1440px · 1920px.

Checks:

- No horizontal scroll unless intentionally designed.
- Navigation, forms, tables, drawers/modals all work at each breakpoint.
- Buttons are tappable. Text does not overflow cards. Sticky elements do not cover content.
- Empty/error/loading states work on all sizes.

---

#### 12. Security tests

Run:

```bash
pnpm audit
```

Also inspect code manually.

Checks:

- No secret or private API key in frontend bundle.
- No `dangerouslySetInnerHTML` unless sanitized and documented.
- No rendering raw user input as HTML. User-generated text is escaped.
- URL params and redirect URLs are sanitized/validated.
- File uploads validate type and size client-side (not relied upon as sole defense).
- Auth tokens not stored unsafely. No sensitive data in logs, query params, or `localStorage`.
- Protected UI backed by backend checks — hidden buttons are not real security.
- CSP headers considered for production. Third-party scripts minimized.

Security payload tests (must render as harmless text):

```
<script>alert(1)</script>
<img src=x onerror=alert(1)>
javascript:alert(1)
"><svg/onload=alert(1)>
```

---

#### 13–20. Behaviour checks by area (manual — run the ones the change touches)

- **Forms**: valid · empty required · invalid formats · long text · duplicate submit (button
  disables) · slow network · failed request · server validation mapped to fields · focus
  moves to the first error · input survives a recoverable error · cancel/reset · unsaved
  changes warning.
- **API and network**: endpoint, method, payload shape · loading and error states · 401 →
  login, 403 → denied state, 404 → not found, 500 → graceful error · timeout/offline
  acceptable · no duplicate fetches or loops · requests cancelled on unmount.
- **State**: initialises and resets correctly · filters persist only when intended ·
  selection clears after delete · modal/drawer state does not leak between routes ·
  optimistic UI converges with the server on refetch · cache invalidates after every
  create/edit/delete · no stale Zustand/React Query state · no subscription leaks.
- **Routing**: every route loads · invalid route → 404 · back/refresh on nested pages ·
  direct URL access · breadcrumbs and active nav · a URL with filter/tab/sort/pagination
  params reproduces the same view in a new tab · protected and role-based routes enforce.
- **Error boundaries**: a component crash never blanks the app · fallback offers retry or
  navigate away · failed dynamic imports handled · Suspense fallback appears.
- **UX polish**: no blank loading · empty states say what to do next · human-readable
  errors · destructive actions visually distinct · long names truncate · skeletons match
  the final layout · page title correct.
- **Session**: token expiry mid-session → graceful redirect or refresh prompt · refresh
  keeps view state · logout in one tab is detected in another · hard refresh after
  expiry → login, not a rendered 401 · post-login lands on the requested page.

---

#### 22. UI design (applies to visual components, pages, layouts, forms, tables, dashboards)

> Scope rule: Run this category whenever the task touches any `.tsx` file in `layouts/`, `modules/`, or `components/`. Skip for config-only, type-only, or backend changes.

Doctrine reference: `.claude/DESIGN.md`

**Output contract — all required states present or explicitly N/A:**

- [ ] Empty state (no data yet)
- [ ] No-results state (filtered to nothing) — required for filterable lists
- [ ] Loading and partial loading states
- [ ] Request-failed state with retry path
- [ ] Permission-denied state
- [ ] Read-only mode (when applicable)
- [ ] Archived/deleted record state (when applicable)
- [ ] Conflicting edits state (when applicable — multi-user forms)
- [ ] Unsaved changes warning (forms and settings)
- [ ] Long-running / background job state (when applicable)

**Design non-negotiables:**

- [ ] Page has one dominant anchor; regional anchors subordinate and non-competing (§1.1)
- [ ] State ≠ Action: badge/fact and button/lever look different and sit in different positions (§1.9)
- [ ] Status expressed as words + color + position — never color alone (Layer 4)
- [ ] Actions labeled by risk tier (safe / important / risky / destructive); destructive ones spatially separated (§1.5, Layer 5)
- [ ] Recovery path exists for every consequential action (undo / audit / retry / restore) (Layer 5)
- [ ] Confirmations for dangerous actions state what happens, who is affected, and whether it's reversible — not just "Are you sure?" (§1.10)
- [ ] Consistent components: table, drawer, confirmation, badge reused from `@peppermint/ui` — no per-page reinvention (§1.8)

**Decision ladder applied when principles conflict:**
Safety > Truth > Clarity > Speed > Density > Consistency > Aesthetics

**Verification steps:**

- [ ] `/verify` Step 2b (design scan) ran and passed — no BLOCK violations, WARN items reviewed
- [ ] `/design-check` run for new page patterns, complex flows, or pre-release polish

---

#### 23. Production readiness tests

Run before final answer (runnable subset — `clean`/`test`/`test:e2e` have no scripts yet):

```bash
pnpm install --frozen-lockfile
pnpm lint
pnpm check-types
pnpm build
pnpm audit
```

Checks:

- Fresh install works from scratch. No hidden dependency on local cache.
- Production build succeeds. No generated files missing.
- No broken deployment output. No source maps exposing secrets.
- No debug UI, test routes, or hardcoded environment values in production.

---

### Agentic Git workflow

Never work directly on `main`.

For major modules, frameworks, refactors, or tasks spanning multiple phases:

1. Create a branch: `git checkout -b dev/<work-name>`
2. Create a task todo file: `.todo/<work-name>-todo.md`
3. Track each phase as a checkbox.
4. Commit after each meaningful phase.
5. Update docs before the final commit.
6. Run `/verify` before opening the PR.
7. Push the branch.
8. Open or prepare one PR per task/feature — not one per phase. Use `/pre-pr` to automate.

Use atomic commits. Do not create noisy commits for tiny incomplete edits.

Preferred commit style:

```txt
[<package-or-app>/<area>] <type>: <description>
```

PR description must include:

- summary
- changed files/areas
- screenshots or visual notes for UI work
- docs updated
- checks run
- known risks
- follow-up tasks, if any

If the environment cannot create a PR directly, prepare the PR title and body in the final response.

---

### Dependency standards

Do not add new dependencies unless necessary.

Before adding a dependency:

1. Check whether the repo already has an equivalent package.
2. Check whether `@peppermint/ui`, `@peppermint/utils`, or app-local utilities already solve the need.
3. Explain why the new dependency is needed.
4. Confirm it does not duplicate existing stack responsibilities.

Never add a new styling, form, data-fetching, state-management, animation, icon, or date library without explicit approval.

---

### Security and safety standards

Frontend code must avoid unsafe patterns.

Rules:

- Never expose secrets in frontend code.
- Never hardcode private tokens, API keys, or credentials.
- Never log sensitive user data.
- Sanitize or safely render user-generated HTML.
- Avoid `dangerouslySetInnerHTML`; if needed, document why and sanitize input.
- Validate file uploads on the client where applicable, but do not rely on client validation alone.
- Do not store sensitive auth data in Zustand or localStorage unless the architecture explicitly allows it.

---

### Final response standard for coding agents

When finishing a task, respond with:

- what changed
- docs updated
- checks run
- files touched at a high level
- any assumptions
- any follow-up needed

Do not write long explanations unless asked.

If the task is incomplete, clearly say what is done, what is not done, and why.
