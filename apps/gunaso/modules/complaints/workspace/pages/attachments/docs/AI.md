# Workspace · Attachments — AI Navigation Map

## Purpose

The Attachments tab of the complaint workspace (UC-006 / UC-020): shows the
live quota, a one-at-a-time upload picker, and every file's current
usability — never its raw safety status.

## Module type

One page inside the `workspace` MultiPageModule (`../../`).

## Route

`/complaints/[id]/attachments`

## Entry files

- `attachments.tsx` — `WorkspaceAttachments`, reads `id` via `useParams()`
- `index.ts`

## The rule every edit here must preserve

**Affordances (`Preview`/`Download`) read `isPreviewable`/`isDownloadable`.
The "clean" claim reads `isCertifiedClean`. Access reads `isSafe`. Nothing
reads `status` for any of the three.** A file released over an infected
verdict is usable and downloadable but must never be badged "clean" — see
the long comment block at the top of `attachments.types.ts` before changing
`attachments.utils.ts#attachmentBadge` or either `*UnavailableReason`
function.

## Common edit targets

| Task                                   | Files                                                                         |
| -------------------------------------- | ----------------------------------------------------------------------------- |
| Quota header copy/layout               | `components/quota-header/`                                                    |
| Upload picker behaviour                | `components/upload-zone/`                                                     |
| One row's badge/actions                | `components/file-row/`                                                        |
| Badge wording, unavailable reasons     | `attachments.constants.ts`, `attachments.utils.ts`                            |
| Byte/quota math, string-number parsing | `attachments.utils.ts` (`parseQuotaNumber`, `computeQuotaUsage`)              |
| Upload refusal codes                   | `attachments.types.ts`, `attachments.fixtures.ts`, `attachments.constants.ts` |
| Access-token mint / preview / download | `attachments.api.ts`, `attachments.hooks.ts`, `attachments.utils.ts`          |
| Queries and mutations                  | `attachments.hooks.ts`                                                        |
| Fixture rows (dummy data)              | `attachments.fixtures.ts` — only `attachments.api.ts` may import it           |

## State ownership

- Server data (list, policy, mint token, upload, archive): React Query via
  `attachments.hooks.ts`
- Local UI: none held outside the mutations' own `isPending`/`variables`

## Do not do

- Do not branch any button's existence on `status`.
- Do not let a badge read `isSafe` to decide whether it may say "clean" —
  only `isCertifiedClean` may make that claim.
- Do not compare a policy number (`attachments.types.ts` →
  `AttachmentPolicy`) without `parseQuotaNumber` first — they arrive as
  strings.
- Do not resend a spent download token — a failed transfer already spent it;
  mint a new one (`useDownloadAttachment` already does this on every retry).
- Do not add a delete control here — deletion is an administrator act and is
  absent from this surface, not disabled.
