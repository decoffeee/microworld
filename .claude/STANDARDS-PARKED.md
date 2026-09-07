# Parked Standards — activate a section when its runner lands

These categories describe infrastructure this repo does not have yet (no test runner, no
Storybook app, no bundle analyzer, no cross-browser rig). They are kept here so the target is
not lost, and **they are not read during any tier** — `STANDARDS.md` is the live file. When
a runner lands, move its section back into `STANDARDS.md → Verification` and delete it here.
Do not invent or run scripts named below until they exist in `package.json`.

---

#### 3. Unit tests — DORMANT (no runner configured; do not invent scripts)

Run (once a runner exists — not today):

```bash
pnpm test
pnpm test:coverage
```

Test:

- Utility functions.
- Date, currency, number, and status formatting.
- Permission/role helpers.
- Data mappers and transformers.
- Form validation rules.
- Table filtering/sorting helpers.
- State reducers/stores.
- Edge cases: empty array, null, undefined, invalid input, very long text.

Minimum pass rule:

- Core business logic must be covered.
- No snapshot-only fake coverage.
- Critical helpers should have positive, negative, and edge-case tests.

---

---

#### 4. Component tests — DORMANT (no runner configured; do not invent scripts)

Use Vitest/Jest + Testing Library.

Run (once a runner exists — not today):

```bash
pnpm test:components
```

Test:

- Component renders correctly with normal data.
- Component renders correctly with empty data.
- Loading state appears.
- Error state appears.
- Disabled state works.
- Required fields show validation.
- Buttons, menus, drawers, dialogs, modals, tabs, tables, filters, and pagination behave correctly.
- Keyboard interaction works for menus, dialogs, dropdowns, and forms.

Prefer queries in this order: `getByRole()` → `getByLabelText()` → `getByText()` → `getByPlaceholderText()`.

Avoid fragile tests based on implementation details like internal class names.

---

---

#### 5. Integration tests — DORMANT (no runner configured; do not invent scripts)

Test full feature behavior, not isolated UI pieces.

Examples:

- Create item flow.
- Edit item flow.
- Delete item flow.
- Search/filter/sort flow.
- Form submit with API success.
- Form submit with API validation error.
- Drawer/modal opens, saves, closes, and refreshes list.
- Route params load correct data.
- User permissions hide or disable forbidden actions.
- Optimistic updates roll back on failure.
- Cache invalidation works after mutation.
- Empty, loading, error, and success states are all reachable.

**Data persistence round-trip:** For every create/edit flow, verify the data survives a hard refresh — not just that the API returned a success response.

---

---

#### 6. End-to-end browser tests — DORMANT (no runner configured; do not invent scripts)

Use Playwright or Cypress.

Run (once a runner exists — not today):

```bash
pnpm test:e2e
```

Test on: Chromium · Firefox · WebKit/Safari where possible.

E2E flows:

- User can open the page.
- User can complete the main happy path.
- User can recover from validation errors.
- User can navigate away and back.
- User can refresh without losing required state.
- Protected routes redirect correctly.
- Forbidden users cannot access restricted UI.
- Deep links work.
- Back/forward browser navigation works.
- Toasts/notifications appear correctly.
- Destructive actions require confirmation.
- Cancel buttons actually cancel.

---

---

#### 7. Visual regression tests — DORMANT (no tooling configured; `/visual-review` covers the manual variant)

Test:

- Dashboard · list/table · detail page · create/edit form.
- Empty state · loading state · error state.
- Dark mode · mobile · tablet · desktop.

Checks:

- No layout shift, clipped text, overlapping buttons, or broken spacing.
- No unreadable contrast, hidden actions, or modal/drawer overflow.
- No broken icons, images, or scrollbars.

---

---

#### 10. Performance and optimization tests — DORMANT tooling (`analyze`/`lighthouse` not configured)

Run:

```bash
pnpm build
```

Core Web Vitals targets: LCP ≤ 2.5s · INP ≤ 200ms · CLS ≤ 0.1.

Checks:

- Initial JS bundle is not too large. Heavy components are lazy-loaded.
- Images are compressed and correctly sized. Fonts are optimized.
- No unnecessary re-renders or expensive render-path calculations.
- No huge dependencies for tiny features. No duplicate libraries.
- Route-level code splitting works. Loading skeletons appear for slow data.
- Large lists use pagination or virtualization. Animations do not cause jank.

---

---

#### 11. Bundle and dependency tests — DORMANT analyzer (`pnpm analyze` not configured)

Run:

```bash
pnpm build && pnpm audit
```

Checks:

- No unexpected large package added. No duplicate versions of major libraries.
- No unused or vulnerable dependency. Lockfile is committed.
- Tree-shaking works. Icons imported individually (not as full icon pack).
- Chart, editor, drag/drop, or date libraries are justified.

---

---

#### 19. Storybook component story tests — DORMANT (no `apps/storybook` app exists yet)

Every public-facing UI component in `@peppermint/*` packages must have a story in `apps/storybook` once that app exists.

Stories must cover at minimum: default · loading · empty · error · disabled · dark mode · responsive/constrained-width.

Checks:

- All stories render without console errors.
- Interactive stories verify expected user interactions.
- Story data is realistic, not lorem ipsum placeholder.

---

---

#### 21. Browser compatibility tests

Test on: Chrome · Firefox · Safari/WebKit · Mobile Safari · Android Chrome (where possible).

Checks:

- CSS, sticky/fixed elements, scroll containers, and date inputs work across browsers.
- Drag/drop, file upload, copy/paste, and keyboard shortcuts behave correctly.

---

---

### Storybook and preview standards

When Storybook exists, reusable visual components should include stories.

Stories should cover:

- default
- loading
- empty
- error
- disabled
- selected/active
- responsive or constrained-width examples
- dark mode, if supported

If Storybook does not exist, do not add it unless explicitly asked. For complex visual work, create an app-local preview only if the existing app has a preview pattern.

---
