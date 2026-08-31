# public-portal — Data contract (proposal)

> **Proposal, not a received contract.** See `README.md` in this folder.

Four DTOs cross the public boundary. Each field below is listed with the reason
it is allowed out — a public payload is an allowlist, and a field with no
justification is a field that does not ship.

---

## 1. `TrackingSession`

Returned by `POST /api/v1/public/tracking/sessions/`.

| Field        | Type              | Null? | Why it may be exposed                             |
| ------------ | ----------------- | ----- | ------------------------------------------------- |
| `token`      | `string` (opaque) | no    | It is the caller's own capability.                |
| `expires_at` | ISO 8601 UTC      | no    | The frontend counts down to it and clears itself. |

Nothing else. No complaint id, no internal complaint UUID, no user, no scope
list. The token names the complaint on the server; the client never learns the
internal id.

**Frontend handling:** held in `stores/trackingStore.ts`, in memory only.
No `persist`, no `localStorage`, no cookie set by the client.

---

## 2. `PublicComplaint`

Returned by `GET /api/v1/public/tracking/complaint/`.

| Field                  | Type           | Null? | Why it may be exposed                                       |
| ---------------------- | -------------- | ----- | ----------------------------------------------------------- |
| `public_id`            | `string`       | no    | The caller supplied it. Echoed so the screen can show it.   |
| `status`               | `PublicStatus` | no    | The one thing the portal exists to answer.                  |
| `filed_at`             | ISO 8601 UTC   | no    | The complainant knows when they filed.                      |
| `filed_at_bs`          | `BsDate`       | no    | Same fact, in the calendar the reader uses.                 |
| `status_changed_at`    | ISO 8601 UTC   | no    | "Has anything happened lately" is the second real question. |
| `status_changed_at_bs` | `BsDate`       | no    | As above.                                                   |
| `response_count`       | `integer`      | no    | Count of published responses only. Drives the empty state.  |

**The internal complaint UUID is not in this payload and must never be.** Nothing
in the public app addresses a complaint by internal id; the session does it.

### `PublicStatus` — a closed set of exactly seven

From `project_overview.txt` §8:

```
RECEIVED · REGISTERED · UNDER_REVIEW · FORWARDED_TO_RESPONSIBLE_BODY ·
UPDATE_RECEIVED · COMPLETED · CLOSED
```

The backend owns the internal→public map and it must be **total**: an internal
status with no mapping is a build-time error there (`public_portal.txt` §5.2).
The frontend mirrors the closed set as a TypeScript union with a
`satisfies Record<PublicStatus, …>` display map, so an eighth value added
upstream fails `pnpm check-types` rather than rendering a blank cell.

**The portal never receives or renders an internal status string.**

### `BsDate`

The Bikram Sambat companion object the backend already sends on user-facing dates
(`core/docs/INTEGRATION.md` §4).

| Field       | Type      | Null? |
| ----------- | --------- | ----- |
| `year`      | `integer` | no    |
| `month`     | `integer` | no    |
| `day`       | `integer` | no    |
| `formatted` | `string`  | no    |

`formatted` is server-rendered in Devanagari numerals. The frontend does not
convert AD→BS and must not — a second conversion implementation is a second
source of truth for a date.

---

## 3. `PublicResponse`

Returned by `GET /api/v1/public/tracking/responses/` — a bare array in `data`,
counts in `meta`.

| Field             | Type         | Null? | Why it may be exposed                     |
| ----------------- | ------------ | ----- | ----------------------------------------- |
| `id`              | `uuid`       | no    | React key and nothing more.               |
| `body`            | `string`     | no    | The office chose to publish exactly this. |
| `published_at`    | ISO 8601 UTC | no    | When it was published.                    |
| `published_at_bs` | `BsDate`     | no    | As above.                                 |

**Seven fields on `communications.PublicResponse` that must not appear:**
`author_username`, `published_by_username`, `hidden_by_username`, `state`,
`internal_note`, `complaint` (the internal FK), and any `*_by` actor reference.
`public_portal.txt` §5.6 names `PublicResponseSerializer` as a trap by name —
it leaks three of these — and concludes that **not one existing serializer is
safe to reuse.** The same applies on this side: the frontend's
`PublicResponse` interface is written out explicitly and is never derived from,
or assignable to, a staff response type.

Only `published` rows are returned. The absence of a draft is not signalled —
`response_count` above counts published rows only, so the two never disagree in a
way that reveals an unpublished draft exists.

---

## 4. `FeedbackEligibility` and `FeedbackSubmissionResult`

`FeedbackEligibility` — `GET /api/v1/public/feedback/eligibility/`

| Field        | Type                                                                   | Null?                          |
| ------------ | ---------------------------------------------------------------------- | ------------------------------ |
| `can_submit` | `boolean`                                                              | no                             |
| `reason`     | `"TOO_EARLY" \| "ALREADY_SUBMITTED" \| "PENDING_LIMIT" \| "THROTTLED"` | yes — `null` when `can_submit` |

`FeedbackSubmissionResult` — `POST /api/v1/public/feedback/`

| Field          | Type         | Null? |
| -------------- | ------------ | ----- |
| `state`        | `"received"` | no    |
| `submitted_at` | ISO 8601 UTC | no    |

`state` is a literal, not an enum: `received` is the only value the public may
ever see. `under_review`, `accepted`, `rejected` and `spam` are moderation
states, and a complainant learning that theirs was rejected learns a decision
that belongs to the office. The frontend types it as the literal so a future
payload carrying `"rejected"` fails typecheck instead of rendering.

### Request body — `FeedbackSubmissionInput`

| Field           | Type      | Required | Constraint              |
| --------------- | --------- | -------- | ----------------------- |
| `rating`        | `integer` | yes      | 1–5                     |
| `was_addressed` | `boolean` | yes      | —                       |
| `comment`       | `string`  | no       | ≤ 2000 chars, untrusted |

Validated client-side with Zod through `FormWrapper` for the complainant's sake,
and **again server-side** because the client-side check is a courtesy, not a
control.

---

## 5. Soft delete

The portal deletes nothing and sees no deletion.

A soft-deleted complaint must fail `POST /tracking/sessions/` with the **same**
generic `PUBLIC_PORTAL_TRACKING_LOOKUP_FAILED` as an unknown ID — never a
"this complaint was removed" message, which would confirm the ID had been real
(`SECURITY.md` §3). A session already open when the complaint is soft-deleted
must have its next request fail the same way.

`PublicFeedbackSubmission` rows are **never deleted**, including rejected and
spam ones: `public_portal.txt` §4 — "a rejected submission is evidence."

---

## 6. Cross-app dependencies

| Reads from       | What                                                                           |
| ---------------- | ------------------------------------------------------------------------------ |
| `complaints`     | `public_id`, internal status, dates. **Not `TrackingCredential`** — see below. |
| `communications` | `PublicResponse` rows in `published` state. Promotion target `PublicFeedback`. |
| `audit`          | Writes an event per public request, read and write (`SECURITY.md` §5).         |

**`TrackingCredential` is registration-only and is not read here.** It is still
minted and hashed when a complaint is registered, and the staff portal still
reveals it once — but no public endpoint consumes it, because the session opens
on the `public_id` alone (`SECURITY.md` §1). Anyone finding the model and
assuming the portal verifies it is reading a facility with no consumer.

**The portal writes to no complaint.** `public_portal.txt` §5.7. Feedback lands in
the portal's own `PublicFeedbackSubmission` table; only a staff moderation action
promotes one into `communications.PublicFeedback`.

## Change History

| Date       | Change                                                                                                                                |
| ---------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| 2026-08-09 | Initial proposal, authored by the frontend. No backend implementation exists.                                                         |
| 2026-08-10 | §6 no longer lists `TrackingCredential` as read by the portal. It is registration-only and has no public consumer (`SECURITY.md` §1). |
