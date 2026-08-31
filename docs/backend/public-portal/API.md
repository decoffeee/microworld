# public-portal — API (proposal)

> **Proposal, not a received contract.** See `README.md` in this folder. No route
> below exists in `.backend/gunaso` today.

Six endpoints. Every one is unauthenticated in the sense that it carries no staff
session; four of them require a tracking session token minted by the first.

All responses use the project envelope (`INTEGRATION.md` §2):
`{ success, message, data, meta }`, errors `{ success: false, error: { code, message, details }, meta }`.

---

## 1. Tracking sessions

### 1.1 `POST /api/v1/public/tracking/sessions/`

Exchange a Complaint ID for a short-lived tracking session. **The only endpoint
here that accepts anything other than a session token.**

`permission_key`: `public_portal.tracking_session.create` · risk: `critical` · **public**

**Request**

```json
{ "public_id": "GN-2081-7K4M2QX9RT" }
```

- `public_id` — normalise case and strip whitespace/hyphens **server-side**. The
  complainant may be reading it off a printed slip or a forwarded SMS.

The session opens on the Complaint ID **alone**, per
`.backend/gunaso/concepts/public_portal.txt` §5.1. `TrackingCredential` exists,
is hashed, and is revealed once at registration — but nothing here consumes it.
`SECURITY.md` §1 is the record of what that costs and what carries the load in
its place.

**Response `201`**

```json
{
  "success": true,
  "data": {
    "token": "<opaque>",
    "expires_at": "2026-08-09T10:42:00Z"
  }
}
```

The token is opaque to the frontend — not a JWT, nothing is decoded from it. It
is sent as `Authorization: Bearer <token>` on the four endpoints below.

**Failure — one response for every reason.** Unknown ID, ID that exists but is
not registered, and soft-deleted complaint must be indistinguishable in **status
code, error code, message, and response time** (`SECURITY.md` §3):

```json
{
  "success": false,
  "error": {
    "code": "PUBLIC_PORTAL_TRACKING_LOOKUP_FAILED",
    "message": "We couldn't find a complaint with that number.",
    "details": {}
  }
}
```

`401`. Never `404`. Never a `details` payload naming a cause.

Throttled per IP **and** per `public_id` — see `SECURITY.md` §2. On throttle:
`429` with `PUBLIC_PORTAL_TRACKING_THROTTLED` and a `retry_after` seconds integer
in `details`, which the frontend renders as a wait, not as a failure.

### 1.2 `DELETE /api/v1/public/tracking/sessions/current/`

End the tracking session. `permission_key`: `public_portal.tracking_session.revoke` · risk: `low`

`204`. Idempotent — an already-expired token also returns `204`, because a
distinct answer would confirm the token had once been valid.

---

## 2. The public projection

### 2.1 `GET /api/v1/public/tracking/complaint/`

The complaint the session was opened against. **No path parameter** — the
complaint is determined by the token, never by the URL, so the Complaint ID never
enters browser history, a `Referer` header, or an access log.

`permission_key`: `public_portal.public_complaint.read` · risk: `medium`

**Response `200`**

```json
{
  "success": true,
  "data": {
    "public_id": "GN-2081-7K4M2QX9RT",
    "status": "FORWARDED_TO_RESPONSIBLE_BODY",
    "filed_at": "2026-05-14T04:11:00Z",
    "filed_at_bs": {
      "year": 2082,
      "month": 1,
      "day": 31,
      "formatted": "२०८२ बैशाख ३१"
    },
    "status_changed_at": "2026-08-01T09:20:00Z",
    "status_changed_at_bs": {
      "year": 2082,
      "month": 4,
      "day": 16,
      "formatted": "२०८२ श्रावण १६"
    },
    "response_count": 2
  }
}
```

`status` is one of exactly seven values (`DATA_CONTRACT.md` §2). The internal→public
map lives in the backend and must be **total** — an unmapped internal status is a
build-time error there, not a `null` here.

**The frontend will treat any additional field in this payload as a contract
bug and raise it**, per the ten forbidden exposures in `SECURITY.md` §4.

### 2.2 `GET /api/v1/public/tracking/responses/`

Published responses only. Paged.

`permission_key`: `public_portal.public_response.list` · risk: `medium`

Filters to `communications.PublicResponse` rows in the **published** state for
the session's complaint. Draft, ready, returned-to-draft, and archived responses
must not appear, and the payload must not indicate that they exist.

**Response `200`** — `data` is a bare array, counts in `meta`:

```json
{
  "success": true,
  "data": [
    {
      "id": "…uuid…",
      "body": "तपाईंको उजुरी सम्बन्धित निकायमा पठाइएको छ।",
      "published_at": "2026-08-01T09:20:00Z",
      "published_at_bs": { "…": "…" }
    }
  ],
  "meta": { "count": 2, "next": null, "previous": null }
}
```

No `author_username`, no `published_by_username`, no `hidden_by_username`.
`public_portal.txt` §5.6 names `PublicResponseSerializer` specifically as a trap:
**no existing serializer is safe to reuse here.**

---

## 3. Feedback

### 3.1 `GET /api/v1/public/feedback/eligibility/`

Whether this complaint can accept feedback right now, and if not, why — asked
before the form renders so the complainant is never sent into a form that will
reject them.

`permission_key`: `public_portal.feedback_submission.check_eligibility` · risk: `low`

```json
{
  "success": true,
  "data": {
    "can_submit": false,
    "reason": "ALREADY_SUBMITTED"
  }
}
```

`reason` is `null` when `can_submit` is `true`, otherwise one of:
`TOO_EARLY` (the complaint has not reached a status at which feedback is
meaningful), `ALREADY_SUBMITTED` (a submission from this session is pending or
accepted), `PENDING_LIMIT` (the per-complaint pending cap is reached),
`THROTTLED`.

> **Open question for the backend team, from `public_portal.txt` §12 Q3:** at
> which statuses may feedback be submitted? The frontend renders whatever
> `TOO_EARLY` means without needing to know — but the answer belongs in the
> backend, not in a status list duplicated here.

### 3.2 `POST /api/v1/public/feedback/`

`permission_key`: `public_portal.feedback_submission.create` · risk: `high`

**Request**

```json
{
  "rating": 4,
  "was_addressed": true,
  "comment": "Response was clear but took a long time."
}
```

- `rating` — integer 1–5, required.
- `was_addressed` — boolean, required. Distinct from the rating: a matter can be
  addressed badly or unaddressed politely.
- `comment` — optional free text, max 2000 characters. **Untrusted input.**

**Response `201`**

```json
{
  "success": true,
  "data": { "state": "received", "submitted_at": "2026-08-09T10:05:00Z" }
}
```

The submission enters the moderation queue. The response **must not** claim the
feedback has been recorded on the complaint — it has not, and it may never be.
The frontend's success copy says it was received and will be reviewed.

Never returns the submission's id, its moderation state thereafter, or any
previously submitted feedback. There is no `GET` counterpart and there must not
be one: a complainant reading back a rejected submission's state learns a
moderation decision that is the office's, not theirs.

---

## 4. What is deliberately absent

| Not proposed                              | Why                                                                                                                        |
| ----------------------------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| Public complaint submission               | `public_portal.txt` §11 — permanently out of scope. Complaints are created by staff after manual verification.             |
| Public supplements                        | §11 — deferred. `project_overview.txt` §10 specifies it; the backend draft defers it. Frontend follows the backend.        |
| Public attachment upload                  | §11 — refused. `attachments/docs/SECURITY.md` §5: **no malware scanner is configured.** A public upload path is a blocker. |
| Any account, password, or reset           | §11 — the complainant has no account by design.                                                                            |
| Status-change notification to the citizen | §11 — out of scope. `notifications` sends staff-composed messages; the portal does not subscribe anyone to anything.       |
| A `GET` on a feedback submission          | §3.2 above.                                                                                                                |

## Change History

| Date       | Change                                                                                                                                           |
| ---------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| 2026-08-09 | Initial proposal, authored by the frontend. No backend implementation exists.                                                                    |
| 2026-08-10 | §1.1 drops `tracking_credential`. The session opens on the Complaint ID alone, per `public_portal.txt` §5.1; `SECURITY.md` §1 records the trade. |
