# Attachment Detail — AI Map

## Purpose

One file, read from every angle: is it usable, is it certified clean, who has
touched it, and where else does it appear. The escalation path an urgent file
carries — an administrator lands here straight from a queue and finds the
console deep link on the same page, not back in a list.

## Module type

`ContainedModule` — one route, no nested pages.

## Route

`/attachments/[attachmentId]`

## Entry files

- `attachment-detail.tsx` — `ModuleAttachmentDetail`, reads `useParams<{ attachmentId }>()`
- `index.ts` — barrel

## The rule this module exists to enforce

**"Certified clean" and "usable" are two different questions.** Never derive
both from one flag. `AttachmentRecord` carries four independent booleans —
`isCertifiedClean`, `isSafe`, `isPreviewable`, `isDownloadable` — and every
consumer binds to exactly one. See the block comment on `AttachmentRecord` in
`attachment-detail.types.ts` before touching any of the four.

## Common edit targets

| Task                                                             | Files                                                                                                    |
| ---------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------- |
| Held / usable / archived viewer states                           | `components/viewer-panel/viewer-panel.tsx`                                                               |
| Safety key/value block                                           | `components/safety-panel/safety-panel.tsx`, `.constants.ts` (`CERTIFIED_CLEAN_LABEL`)                    |
| Preview / Download / Archive actions                             | `components/actions-panel/actions-panel.tsx`                                                             |
| "Who has touched this file" trail                                | `attachment-detail.tsx` (renders `AppendOnlyTrail` from `@/components`), `toTrailEntries` in `.utils.ts` |
| DTOs                                                             | `attachment-detail.types.ts`                                                                             |
| Endpoints                                                        | `attachment-detail.api.ts`                                                                               |
| Dummy data (4 files: held/clean/released-over-infected/archived) | `attachment-detail.fixtures.ts`                                                                          |
| Queries / mutations                                              | `attachment-detail.hooks.ts`                                                                             |
| Byte-size parsing, checksum formatting                           | `attachment-detail.utils.ts`                                                                             |

## State ownership

- Attachment record, integrity, access events, usage — React Query (`attachment-detail.hooks.ts`)
- "Where else this file is used" disclosure open/closed — local `useState` in `ActionsPanel`
- No Zustand store; nothing here is shared across modules

## API seam

`attachment-detail.api.ts` is the integration seam — five real functions
(`fetchAttachment`, `fetchAttachmentIntegrity`, `fetchAccessEvents`,
`mintAccessToken`, `archiveAttachment`, `fetchAttachmentUsage`), fixture
bodies, no mock server, no artificial latency. `sizeBytes` arrives **as a
string** — always go through `parseByteSize` / `formatByteSize`, never
compare or format it raw.

Delete `attachment-detail.fixtures.ts` when the backend is wired; only
`attachment-detail.api.ts` moves with the real endpoints.

## Access tokens — do not get this backwards

- **Preview** — reusable for 120s, permits range requests. Modelled as a
  `useQuery` (`usePreviewToken`) because re-deriving it declaratively is safe.
- **Download** — **single-use**. An aborted transfer spends it exactly like a
  completed one. Modelled as a `useMutation` (`useMintDownloadToken`), minted
  fresh on every click — never cached, never retried with the same token.

## Known risks / do not do

- Do not collapse `isCertifiedClean` / `isSafe` / `isPreviewable` /
  `isDownloadable` into one flag — see "The rule this module exists to
  enforce" above.
- Do not badge a released-over-infected file "clean" — `CERTIFIED_CLEAN_LABEL`
  is keyed on `ScanVerdict`, not on `isSafe`, for exactly this reason.
- Do not imply Archive destroys the bytes — it hides the file; there is no
  restore, but the bytes are kept. See `AttachmentRecord.isArchived` comment.
- Do not treat "held" and "archived" as the same state — they render
  different viewer copy and different action-unavailable reasons.
- Do not render "Open in console →" or "Archive" as `disabled` for a
  non-administrator — both are absent, per hidden-beats-disabled.
