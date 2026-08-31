# Sign-in split — 40/60 pre-auth surface

Redesign the mojito-app sign-in as a 40/60 split: form column left, brand panel
right. Adds Google/Apple provider sign-in, a forgot-password page, a proper
logo, and a terms/privacy end note.

Confirmed with the user: value-prop carousel in the aside · real
`/forgot-password` page · providers fixture-backed through the API seam ·
credential stays `username`.

## Phase 1 — Package groundwork

- [x] `@peppermint/ui/icons`: add `AppleLogoIcon`, `GoogleLogoIcon` (alphabetical)
- [x] `AuthShell`: optional `aside` slot → 40/60 split, left-aligned bands
- [x] `AuthShell.types.ts`: document the `aside` contract
- [x] `packages/admin/docs/AuthShell.md` + `usage-doc/admin/AuthShell.md`
- [ ] Commit

## Phase 2 — Brand + aside

- [ ] `components/brand-mark/` — the Mojito logomark + wordmark (inline SVG)
- [ ] `components/auth-aside/` — value-prop carousel, reduced-motion aware
- [ ] `auth.constants.ts` — slides, legal hrefs, provider copy
- [ ] `components/auth-frame/` — pass `aside`, use the new mark
- [ ] Commit

## Phase 3 — Sign-in surface

- [ ] `auth.types.ts` — `AuthProvider`, `ForgotPasswordValues`
- [ ] `auth.api.ts` — `signInWithProvider`, `requestPasswordReset` seams
- [ ] `auth.fixtures.ts` — provider + reset fixtures
- [ ] `auth.hooks.ts` — `useSignInWithProvider`, `useRequestPasswordReset`
- [ ] `components/provider-buttons/` — Google + Apple
- [ ] `components/legal-note/` — terms + privacy end note
- [ ] `sign-in-fields` — forgot-password link, divider, provider block
- [ ] `pages/sign-in/sign-in.tsx` — recompose
- [ ] Commit

## Phase 4 — Forgot password

- [ ] `auth.schema.ts` — `forgotPasswordSchema`
- [ ] `components/forgot-password-fields/`
- [ ] `pages/forgot-password/` — form + neutral sent state
- [ ] `app/forgot-password/page.tsx`
- [ ] `modules/core/auth/index.ts` barrel
- [ ] Commit

## Phase 5 — Docs + verification

- [ ] `modules/core/auth/docs/AI.md`
- [ ] `apps/mojito-app/docs/AI.md` (routes, the "no reset" claim, design docs)
- [ ] `pnpm format && pnpm check-types && pnpm lint && pnpm build`
- [ ] Commit
