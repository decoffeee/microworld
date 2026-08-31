# `modules/documents` — AI map

The organization's file library, over the backend `documents` module — the canonical file
foundation for the whole system. Contract: `docs/api-contracts/documents.md`.

## Routes

- `/documents` — `Documents.tsx`, List pattern. Filters in URL params.
- `/documents/[documentId]` — `detail/DocumentDetail.tsx`, Detail pattern.
- `/documents/records` — `records/Records.tsx`, the records desk.

## The one rule everything here follows

**Availability is never re-derived.** `fileAvailability()` in `lib/documents/scan.ts` is
the single place deciding what a file's state _means_, and every surface reads it —
including `ScanStateBadge`, which the cases module also uses.

A `201` does not mean downloadable: images are re-encoded and released immediately,
everything else is quarantined pending a scan with no completion signal and no upper
bound. The upload modal stays open afterwards to report which actually happened, and
detail rows poll with backoff rather than waiting for a signal that never comes.

## Claims the copy deliberately does not make

- **Disposal does not erase bytes.** It destroys the _record_ on schedule. Several
  documents can share one file, and erasure is an operator-run command this API can
  neither trigger nor report on.
- **A `null` retention due date is correct**, not missing — a withdrawal-triggered
  schedule has no due date while the document still circulates.
- **Releasing one hold does not free a document.** `HoldsPanel` counts _open_ holds.
- **Revoking a release does not stop the bytes** — that happened automatically when the
  regression was recorded. Revoking records the decision.
- **An empty list is usually the visibility filter**, not an empty organization:
  confidential and restricted documents are visible only to whoever added them.

## Gaps that shape the UI

No metadata update endpoint (titles and sensitivity are set at upload only), no
un-withdraw, no add-version, no bulk disposal, and nothing notifies anyone of a scan
regression — hence the findings panel.
