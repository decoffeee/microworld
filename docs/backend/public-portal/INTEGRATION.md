# public-portal — Integration (proposal)

> **Proposal, not a received contract.** See `README.md` in this folder.
> §2 below restates conventions the backend already implements project-wide; the
> rest is proposed.

## 1. Module

The public tracking surface. A complainant holding a Complaint ID checks where
their complaint has reached and leaves feedback on how it was handled. Nothing
else.

Consumed by one app: `apps/gunaso-public` (dev port 3202). No other app calls
these endpoints, and this app calls no other endpoints.

## 2. Requires

| Depends on       | For                                                          | Breaks without it                                     |
| ---------------- | ------------------------------------------------------------ | ----------------------------------------------------- |
| `complaints`     | `public_id`, internal status, dates (**not the credential**) | Nothing resolves; the portal has no data at all       |
| `communications` | `PublicResponse` rows in `published` state                   | The status page shows status with no responses        |
| `audit`          | An event per public request                                  | No evidence, no scraping detection (`SECURITY.md` §5) |

**Not required, deliberately:** `authenticate`. `public_portal.txt` §7 — no code
path in this module may consult a staff session.

## 3. Conventions

These are the project's existing conventions (`core/docs/INTEGRATION.md` §2–§5),
restated because the frontend is written against them:

- Base prefix `/api/v1/`.
- Success `{ success, message, data, meta }`; error
  `{ success: false, error: { code, message, details }, meta }`.
- Error codes are `APP_RESOURCE_REASON` upper-snake. **Branch on the code, never
  the message** — the frontend does exactly this.
- Pagination `?page=` / `?page_size=`, default 20 / max 100. `data` is a **bare
  array**; `meta.count` carries the total and `@peppermint/admin` maps it to
  `total`.
- Times are ISO 8601 UTC. User-facing dates carry a `_bs` Bikram Sambat companion
  object rendered server-side (`DATA_CONTRACT.md` §2).
- IDs are UUIDs — but note that **no internal UUID crosses this boundary**
  (`DATA_CONTRACT.md` §2).

**Auth is different here and that is the point.** The rest of the project uses a
staff JWT from `POST /api/v1/auth/login/`. This module uses an opaque tracking
token from `POST /api/v1/public/tracking/sessions/`, carried the same way
(`Authorization: Bearer …`) so the transport is boring, but naming a tracking
session rather than a user. The two token types must not be interchangeable: a
staff token must be rejected here, and a tracking token must be rejected
everywhere else.

## 4. Frontend client configuration

`apps/gunaso-public/lib/api.ts` calls `configureApiClient` from
`@peppermint/api-client` with **`refreshEndpoint` omitted** — the field is
already optional, and omitting it disables the 401 refresh flow entirely
(`packages/api-client/src/types.ts`). That is correct here: a tracking session
does not refresh. When it expires, the complainant enters their Complaint ID
again.

Re-entry is one field, so it is close to frictionless — which is the right trade
for a citizen on a slow connection and the wrong one for the bystander who picks
up the same phone. The control that makes a reload safe is therefore **not** the
cost of re-entry; it is that the token is held in memory only and is gone the
moment the tab is (`SECURITY.md` §7).

`getAccessToken` returns the tracking token from `stores/trackingStore.ts`;
`onAuthFailure` clears the store and returns to `/`.

## 5. Dependency order

1. The internal→public status map (`public_portal.txt` §5.2). It "does not exist
   anywhere in this project today", must be total, and is now the first thing to
   build — under ID-only there is no credential-verification path ahead of it.
2. A **global rate ceiling** on `POST /tracking/sessions/` (`SECURITY.md` §2,
   tier 0), together with the per-IP and per-`public_id` tiers and the
   **fixed-time** lookup of §3. These are not follow-up hardening: with one
   factor they are the controls, and the endpoint should not ship without them.
   The global ceiling in particular is the one number the whole ID-only decision
   rests on — §1 shows the same search taking 3,500 years or 31 hours depending
   on it.
3. Public serializers, written from scratch — §5.6 of the draft found no existing
   serializer safe to reuse.
4. The six endpoints in `API.md`.
5. The moderation surface for `PublicFeedbackSubmission`, in the **staff**
   portal or console — not here.

Tracking-credential verification is **off this critical path**. The helpers
(`generate_tracking_credential`, `normalize_tracking_credential`,
`hash_tracking_credential`) stay unconsumed, and `SECURITY.md` §1 keeps them
recorded as the unspent second factor.

## 6. Flows

**Track a complaint**

```
Tracking entry (/)                  POST /public/tracking/sessions/   {public_id}
  ├─ 401 →  one generic refusal, no detail, no retry hint beyond a wait
  ├─ 429 →  a wait, not a failure — details.retry_after, submit disabled until it elapses.
  │         Safe only because SECURITY.md §2 requires the per-public_id bucket to
  │         behave identically for IDs that exist and IDs that do not. It is NOT
  │         independent of the submitted ID.
  ├─ 5xx →  an outage message, distinct. This one genuinely is independent of the
  │         submitted ID, and "we couldn't find it" during an outage makes a citizen
  │         holding a valid ID give up on a complaint that is fine
  └─ 201 →  token held in memory, redirect to /status
Status (/status)                    GET  /public/tracking/complaint/
                                    GET  /public/tracking/responses/
  └─ 401 at any point → clear store, refusal screen at /status, no redirect
```

**Leave feedback**

```
Status (/status)                    GET  /public/feedback/eligibility/
  ├─ can_submit false → the entry point to the form is not offered; reason is explained
  └─ can_submit true  → /status/feedback
Feedback (/status/feedback)         POST /public/feedback/   {rating, was_addressed, comment?}
  └─ 201 → "received, will be reviewed" — never "recorded on your complaint"
```

**Session end**

```
Inactivity timer expires, or the complainant leaves
  → store cleared client-side
  → DELETE /public/tracking/sessions/current/   (best-effort; 204 either way)
```

## 7. Gaps

Stated plainly, because `FRONTEND_README.md` says to read this section before
designing anything:

0. **No global rate ceiling is specified anywhere, and ID-only depends on one.**
   `SECURITY.md` §2 tier 0 states the requirement but cannot state the number —
   it depends on where it is enforced (Django, reverse proxy, or CDN) and who
   owns it. Take this one to the backend team first.
1. **None of this exists.** Zero of the six endpoints are implemented. The
   frontend ships fixture-backed against them, exactly as `apps/gunaso` and
   `apps/gunaso-admin` do against their (real) endpoints.
2. **The internal→public status map does not exist** (`public_portal.txt` §5.2),
   and under ID-only it is the first blocker rather than the second.
3. **The §5.1 ID-only deviation still has no §28 approval.** The decision itself
   is settled — the frontend builds one field — but the draft records it as
   needing an approval that has not been given, and that approval is a live item
   for the backend team, not a frontend concern.
4. **The credential-verification path does not exist**, and is no longer needed.
   Noted because the credential is still minted and hashed at registration, so
   anyone reading `complaints/services.py` will find a facility with no consumer.
   `SECURITY.md` §1 says why it is being left that way.
5. **Two of the draft's twelve open questions are unanswered** and are surfaced
   as opaque reasons (`TOO_EARLY`, `PENDING_LIMIT`) rather than guessed at. Q1
   is now answered (`SECURITY.md` §9).
6. **Public supplements are deferred and attachment upload is refused**, so the
   portal is read-and-feedback only. `project_overview.txt` §10 specifies
   supplements; the backend draft §11 defers them. The frontend follows the
   backend and leaves no half-built affordance behind.

## Change History

| Date       | Change                                                                                                                                                       |
| ---------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 2026-08-09 | Initial proposal, authored by the frontend. No backend implementation exists.                                                                                |
| 2026-08-10 | ID-only. §1 and §6 drop the credential, §4 restates why a reload is safe, §5 reorders the dependency chain, §7 reworks the gaps around the settled decision. |
| 2026-08-10 | Review fixes. §2 drops the credential from the `complaints` dependency row; §5 and §7 promote the global rate ceiling to the first blocker.                  |
