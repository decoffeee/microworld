# public-portal — a proposal, not a received contract

**Every other folder under `docs/backend/` holds documentation the backend team
sent. This one does not.** It is the frontend's written request for a surface
that does not exist yet, and it must be read that way.

## Why it exists

`apps/gunaso-public` is being built against no backend. The audit that preceded
it found:

- All **297** registered endpoints in `.backend/gunaso` require a staff session.
  The only unauthenticated routes in the entire project are `GET /health/` and
  `GET /ready/`. There is no `AllowAny` anywhere in the Python source.
- `.backend/gunaso/FRONTEND_README.md` states it directly: _"there is no public
  complainant-facing surface at all: no tracking login, no public status page, no
  supplements submitted by a citizen, no feedback form."_
- `.backend/gunaso/concepts/public_portal.txt` is a **draft, status PENDING USER
  REVIEW**, and its own header says it "is NOT authorization to build
  (CLAUDE.md §36)".

So the frontend cannot consume a digest here. It can only state precisely what it
needs, so that when the backend app is written the two do not have to be
reconciled after the fact — which is exactly the failure the console's eight
invented namespaces represent today.

## Status of each file

| File               | Status                                                                               |
| ------------------ | ------------------------------------------------------------------------------------ |
| `API.md`           | **Proposal.** Endpoint shapes the frontend will call. No backend route matches yet.  |
| `DATA_CONTRACT.md` | **Proposal.** DTO shapes, with every field justified against what may be exposed.    |
| `INTEGRATION.md`   | **Proposal**, except §2 conventions, which restate the backend's existing behaviour. |
| `SECURITY.md`      | **Requirements the frontend cannot enforce.** This is the most important file here.  |

## When the backend arrives

Replace these files wholesale with what the backend team sends, then run
`/sync-api gunaso-public public-portal`. Do **not** merge the two by hand: if the
real contract differs, the real contract wins, and the diff between it and this
proposal is worth reading once before deleting this note.

## The one decision embedded here

`public_portal.txt` §5.1 proposes the **Complaint ID alone** as the credential and
records it as a deviation from `project_overview.txt` §9 still awaiting a §28
approval. **This proposal follows it: one field, no tracking credential.**

That is a deliberate choice with a known cost, not an omission. `SECURITY.md` §1
is the record — the three ways the ID leaks (it is minted by a clerk and travels
by SMS, email and printed slip; `forwarding/services.py` puts it in the subject
line of the ministry email; it cannot be rotated), and the controls that now have
to carry the weight a second factor would have carried: per-IP **and**
per-`public_id` throttling, a fixed-time lookup, audited failures, short
sessions, and moderation on everything the portal accepts.

The second factor is built and unused. If the ministry exposure is later judged
unacceptable, reversing this is one field on one form and one verification path
on one endpoint.
