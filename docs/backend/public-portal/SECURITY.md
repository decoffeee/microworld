# public-portal — Security (requirements the frontend cannot enforce)

> **Proposal, not a received contract.** See `README.md` in this folder.
>
> This is the most important file here. Everything below is a control that lives
> in the backend. The frontend can present them, but it cannot be the thing that
> makes them true — a control implemented only in a client is not a control.

This app is the project's only untrusted-input boundary. Assume every endpoint is
being called in a loop from many addresses; `public_portal.txt` §2 names the abuse
script as a first-class actor, and every rule below reads as if that is the
caller.

---

## 1. One factor, and what it costs

The tracking session opens on the **Complaint ID alone**, following
`.backend/gunaso/concepts/public_portal.txt` §5.1. That draft records the choice
honestly as a departure from `project_overview.txt` §9 — which mandates ID + OTP
or a high-entropy tracking key — and needing a §28 approval. This section is the
record of what the choice costs, because the cost is real and does not disappear
by being unwritten.

**The accepted risk.** The draft's own "what it costs" list, unchanged:

- **The ID is not secret in practice.** It is minted by a clerk, not the
  complainant. Every staff account can read it. It travels by SMS, by email
  (`complaint_public_id` is an approved notification template variable), on
  printed slips, and by dictation.
- **It reaches the ministry.** `forwarding/services.py` puts the public ID in the
  **subject line and body** of the email forwarded to a government body. Every
  recipient there — possibly including the officer the complaint is about — can
  thereafter track it and file feedback on it. The draft flags this as "the one
  exposure that should be consciously accepted or fixed before launch."
- **It cannot be rotated.** `public_id` is `unique` and `editable=False` with no
  reissue path. A leaked ID is leaked permanently.

**What carries the load instead — and what it does not.** Be precise about this,
because the honest version is narrower than "the other controls make up for it".

Only **one** of the controls below is a barrier to an attacker who wants to find
_some_ complaint. The rest bound the damage, shorten the window, or produce
evidence after the fact. Say which is which:

- **Rate limiting** (§2) — the only preventive control, and only in its
  **global** form. The arithmetic matters. The ID suffix is 10 Crockford Base32
  characters, `32^10 = 2^50 ≈ 1.13 × 10^15`. An attacker is not searching for a
  specific complaint, though — any hit will do, so the work factor is the
  space divided by the number of live complaints. At 10,000 live complaints that
  is ~1.13 × 10^11 attempts for an expected hit, which is **31 hours at
  1,000,000 attempts per second** and **13 days at 100,000/s**.

  Per-`public_id` throttling does nothing against this: the attacker submits a
  different ID every time, so every bucket is fresh. Per-IP throttling is
  defeated by distribution — `public_portal.txt` §2 names the botnet
  explicitly. **What actually bounds the attack is the total request rate the
  service will serve at all**, and at a plausible global ceiling of 1,000/s the
  same search takes ~3,500 years. So the ceiling is the control, and §2 must
  state it as a number rather than leave it to whatever the infrastructure
  happens to permit. **This is the single most important requirement in this
  file.**

- **Fixed-time lookup on every path** (§3). With one field, response time is the
  only remaining channel, so it is the only one left to close.
- **Auditing of failed lookups as well as successes** (§5). `PublicTrackingView`
  is the scraping detector, and a single-factor surface is the one that most
  needs it.
- **Short sessions with an inactivity timeout** (§7). The window in which a
  leaked ID is useful to a bystander on a shared device is bounded by this.
- **Moderation** (§6). A ministry recipient who tracks the complaint still cannot
  get feedback onto the record without a clerk promoting it — the portal never
  writes to a complaint (§8).

Note what is **not** claimed. Auditing detects the walk; it does not stop it.
Short sessions bound what a bystander gets from a borrowed phone; they do nothing
against a scripted search. Moderation stops writes, not reads. None of these
turns a clerk-minted, email-broadcast, non-rotatable 50-bit identifier into a
credential, and this file should not be read as saying they do. **They are
mitigations around an accepted risk, not a replacement for the factor that was
removed.** The only reason the accepted risk is tolerable at all is the global
rate ceiling above — which is why it has to be a real number that someone owns,
and not an assumption.

**The unspent option.** The second factor exists and is already built:
`TrackingCredential` in `complaints/services.py` — 20 characters in groups of 5,
~100 bits, `make_password`-hashed with a salt, one active per complaint,
plaintext disclosed exactly once at registration (`plaintext_disclosed_at`). The
staff portal already reveals it
(`apps/gunaso/modules/core/registry/components/credential-reveal/`). No endpoint
in the project consumes it to authenticate anybody. If the ministry exposure is
later judged unacceptable, the fix is a second field on one form and a
verification path on one endpoint — cheap, and recorded here so it stays cheap.

## 2. Rate limiting — global, per IP, **and** per Complaint ID

Three tiers, and they defend against different things. Per IP alone is defeated
by a botnet. Per ID alone is defeated by one host walking many IDs — every
attempt hits a fresh bucket, so it contributes nothing at all against
enumeration. `public_portal.txt` §5.3 requires the first two; §1 above shows why
the third is the one that actually holds.

**Tier 0 — a global ceiling on `POST /tracking/sessions/`.** An absolute cap on
attempts per unit time across all callers, enforced at the edge, independent of
source address. §1 does the arithmetic: at 1,000/s an expected hit against
10,000 live complaints takes ~3,500 years; at 1,000,000/s it takes 31 hours. The
whole security argument for ID-only rests on which of those numbers is true, so
the ceiling must be **a configured value with a named owner**, not whatever the
infrastructure happens to allow. Excess is shed with the same `429` shape as the
other tiers.

> **Open question for the backend team:** what is that number, and where is it
> enforced — Django, the reverse proxy, or the CDN? The frontend cannot see it
> and cannot check it. It is the one requirement in this file whose absence
> silently invalidates the rest.

Then the two per-caller tiers (`public_portal.txt` §5.3):

| Endpoint                     | Suggested limit                                                        |
| ---------------------------- | ---------------------------------------------------------------------- |
| `POST /tracking/sessions/`   | per IP **and** per `public_id`; a temporary lock after repeated misses |
| `GET /tracking/complaint/`   | per session token, generous — a complainant may refresh                |
| `GET /tracking/responses/`   | per session token                                                      |
| `GET /feedback/eligibility/` | per session token                                                      |
| `POST /feedback/`            | per IP **and** per `public_id`, plus a cap on pending submissions      |

`project_overview.txt` §9 additionally requires a temporary lock after repeated
failures. Throttle responses are `429` carrying `retry_after` seconds in
`details`; the frontend renders a wait, not a failure.

**The per-`public_id` bucket must behave identically for IDs that exist and IDs
that do not**, and this is load-bearing. A per-ID bucket means a `429` can be
returned for an ID the caller has never sent before — the bucket may have been
filled by someone else, by a shared NAT, or by a previous attacker — so the
response _does_ depend on the submitted ID. That is acceptable only while the
throttle state is a pure function of request volume against that string. The
moment the threshold, the lock duration, the `retry_after` value, or whether a
bucket is created at all differs between a real complaint and an unknown string,
`429` becomes a cleaner enumeration oracle than the `401` it sits beside — it is
distinguishable from the generic refusal by design.

Concretely: create and increment the bucket **before** the existence lookup, on
the normalised ID, with the same limits and the same `retry_after` on every
path.

> **Open question, `public_portal.txt` §12 Q4:** what is the pending-submission
> cap per complaint? The frontend surfaces it as `PENDING_LIMIT` without needing
> the number.

## 3. No enumeration oracle, in content **or** in timing

Unknown ID · ID that exists but was never registered · soft-deleted complaint —
all three produce the **identical** `401`, error code, message, and
`details: {}` (`public_portal.txt` §5.5).

Timing counts, and with a single factor it is the **only** remaining channel, so
it is the one that has to be closed properly. A lookup that returns immediately
on an ID that matches no row, but does index work, row hydration and a
soft-delete check on one that does, is a working oracle for "does this Complaint
ID exist" even with byte-identical bodies. The requirement is a **fixed-time
lookup path**: every branch — no row, unregistered row, soft-deleted row, valid
row — performs the same work before answering, padding with a dummy comparison
where a real one has nothing to compare against.

This is more demanding than it was under the two-factor design, where a
`check_password` on every path did most of the levelling for free. Under ID-only
there is **no submitted secret and therefore no comparison to make** — so "run
the comparison against a dummy hash" is not an instruction that can be followed
literally, and a backend engineer could satisfy the sentence while shipping an
oracle. What is actually required:

1. **Normalise and validate identically on every request.** Case-folding,
   whitespace and hyphen stripping, and any length or alphabet check all run
   before the lookup and take the same path for a well-formed unknown ID as for
   a real one. A cheap "that isn't even the right shape" rejection is itself an
   oracle for the ID format.
2. **Throttle before you look up** (§2), so throttle state cannot depend on
   existence.
3. **Same query shape, same row handling, on every branch.** Unknown, existing
   but unregistered, soft-deleted, and valid must issue the same query and do
   the same bounded work with the result. No early return that skips hydration.
4. **Pad with one calibrated fixed-cost operation on every branch** — a KDF
   verification against a constant dummy hash is the conventional choice, not
   because there is anything to verify, but because it dominates and flattens
   the variance underneath it. A `sleep` to a fixed deadline is acceptable only
   if the deadline exceeds the slowest real path under load.
5. **Keep logging, serialisation and error construction identical.** An audit
   write that happens only on a hit is a timing signal and a §5 violation at the
   same time.
6. **Test it statistically, under production-like cache and load.** The
   acceptance criterion is that the timing distributions for hit and miss are
   not separable — not that two wall-clock numbers looked close on a laptop with
   a warm cache.

> **Note for whoever implements this:** the global ceiling in §2 is what makes
> the residual timing signal survivable. These two requirements are a pair, and
> weakening either one puts the whole ID-only decision back on the table.

`project_overview.txt` §9 states it as a rule: **phone or email alone is never
sufficient, and there must be no "does this exist" oracle of any kind.**

## 4. The ten forbidden exposures

`project_overview.txt` §8. None of these may appear in any public payload, in any
field, under any name:

1. The original complaint description
2. The staff-written summary
3. Complainant identity in any form
4. Internal notes
5. Attachments, or the fact that any exist
6. Government body names, emails, or recipient addresses
7. Audit events
8. Staff usernames or any actor reference
9. Internal status transitions and internal status values
10. Security metadata (credential hashes, session internals, throttle counters)

**No public serializer may reuse a staff serializer.** The `public_portal.txt`
§5.6 audit found **not one** existing serializer safe to reuse, and named
`PublicResponseSerializer` and `PublicFeedbackSerializer` specifically: their
names suggest they are already public-safe and they are not — they carry
`author_username`, `hidden_by_username`, `published_by_username`.

Requested: a **regression test asserting all ten categories are absent** from
every public response, not a code review that has to be repeated. The frontend
carries the mirror of this test over its fixtures.

## 5. Every public request is audited — reads included

`public_portal.txt` §5.4, and `PublicTrackingView` in §3 exists for exactly this:
which ID was presented, whether it resolved, when, from what address. An
unauthenticated read surface with no log is an unauthenticated read surface with
no evidence, and this is the scraping detector.

Failed lookups must be audited too — the failures are the attack, and a log of
only the successes is a log of only the times the attack worked.

## 6. Untrusted input

`comment` on a feedback submission is free text from an anonymous caller. Bound
its length server-side (≤ 2000). It is never rendered into an email, a forwarded
document, or a staff screen as HTML. The moderation queue is what makes open
submission acceptable at all (`public_portal.txt` §2, the moderating clerk) —
nothing a member of the public sends reaches the record without a clerk deciding
it should.

## 7. Sessions

`project_overview.txt` §9: short-lived tracking sessions, inactivity timeout,
secure cookies, CSRF protection, secrets hashed, no secrets in logs.

- The token is opaque and server-side. Nothing about it is decoded by the client.
- **The Complaint ID never appears in a URL** — not as a path segment, not as a
  query parameter. `GET /tracking/complaint/` takes no parameter and resolves the
  complaint from the token. This keeps the ID out of browser history, `Referer`
  headers, proxy logs, and shared-device address bars. A citizen may well be on a
  borrowed phone.
- The frontend holds the token **in memory only** — no `localStorage`, no
  `sessionStorage`, no client-set cookie — and clears it on an inactivity timer.
  A reload signs the complainant out; that is the correct trade for a surface
  reachable from a shared device.

## 8. What the portal must not be able to do

`public_portal.txt` §5.7: **the portal never writes to a complaint.** No status
change, no field edit, no supplement, no attachment. A feedback submission lands
in the portal's own table and is inert until a clerk promotes it.

It also must not consult a staff session. §7 of the draft is explicit that the
app **does not depend on `authenticate`** — no code path here may read a staff
session, and "no public endpoint exists outside this app" should stay a property
that can be checked mechanically.

## 9. Open questions carried from the backend draft

Recorded so they are answered rather than rediscovered (`public_portal.txt` §12):

1. Is the ministry ID exposure accepted, or gated behind the tracking
   credential? — **Answered: not gated.** ID-only, accepted; §1 above is the
   record of the trade and of what carries the load in its place.
2. At what statuses may feedback be submitted? — unanswered; surfaced as
   `TOO_EARLY`.
3. What is the per-complaint pending-submission cap? — unanswered; surfaced as
   `PENDING_LIMIT`.
4. Separate Django app, or endpoints added to existing apps? — a backend
   decision; the frontend is indifferent as long as the paths are stable.

## Change History

| Date       | Change                                                                                                                                                                                                                                                                                            |
| ---------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 2026-08-09 | Initial proposal, authored by the frontend. No backend implementation exists.                                                                                                                                                                                                                     |
| 2026-08-10 | ID-only accepted. §1 rewritten as the record of the trade and of the controls that now carry the load; §3 drops the fourth cause and requires a fixed-time lookup; §9 Q1 answered.                                                                                                                |
| 2026-08-10 | Review fixes. §1 no longer claims the remaining controls replace the removed factor; it does the arithmetic and names the global rate ceiling as the only preventive one. §2 gains tier 0 and the uniform-per-ID-bucket rule. §3 replaces "dummy comparison" with six implementable requirements. |
