# mwi-web customer auth — align with customers contract 3.x

Branch `dev/mwi-web-customer-auth`. No new screens (owner: commerce/account UI is out of
scope). Plumbing only: `lib/api.ts`, `stores/auth.ts`, `modules/account/auth/*`,
`lib/errors.ts`, `layouts/app/AppSession.tsx`, `docs/CONTRACT.md`, `.env.example`.

## Phase 1 — contract alignment

- [ ] `lib/errors.ts`: OTP / challenge / session-conflict / origin codes
- [ ] `auth.types.ts`: Profile 3.x fields; optional `refresh`/`trust_token`; CodeChallenge, verify/resend inputs
- [ ] `stores/auth.ts`: cookie-mode session hint; dev-only refresh + trust token storage
- [ ] `lib/api.ts`: credentials on session calls; refresh body optional; `{ access, refresh? }`; refresh only on `token_not_valid`; one retry on `CUSTOMERS_SESSION_CONFLICT`
- [ ] `auth.api.ts`: register → 202 void; login with trust token; `login/verify/`; `login/resend/`; logout with credentials
- [ ] `auth.hooks.ts`: sign-in returns code challenge; verify + resend hooks; register without auto sign-in; restore on hint
- [ ] `auth.fixtures.ts` + `index.ts` barrel
- [ ] `docs/CONTRACT.md` identity section; `.env.example` cookie note
- [ ] format · check-types · lint · build
- [ ] commit
- [ ] review ask (recommended: dual — auth-sensitive)
- [ ] push
