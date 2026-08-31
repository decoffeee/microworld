# `modules/profile` — AI map

`/profile` — the signed-in person's own employee profile. DESIGN.md **Detail** pattern.

## Why the shape is what it is

`profile.sections.ts` is the spine. Thirteen section resources are the same four
endpoints over different field lists, so the table describes each one — fields, controls,
labels — and `SectionList` / `SectionFormModal` stay generic. Adding a field is a line
here, not a component.

Two flags on each definition are load-bearing rather than cosmetic:

- `embedded` — eight sections already arrive on the `GET /me/` payload. Re-fetching them
  would be eight round trips per page load for data already in hand.
- `audited` — **reading** the emergency-contacts list writes a `restricted_view` access
  event naming the viewer. It therefore loads only on explicit request; on mount, opening
  your own profile would manufacture an audit record every time.

## Files

- `Profile.tsx` — page. Header anchor, work column of grouped sections, rail of standing
  facts (completion, biography, history).
- `Profile.hooks.ts` — `useProfile` (profile + completion + the states neither is),
  `useSection` (one section's rows, honouring `embedded` and `audited`).
- `profileView.ts` — `SectionRecord`, and the single contained cast (`fieldValue`) that
  lets a generic list read plain domain interfaces. Domain types must not grow an index
  signature; this is the alternative.
- `profile.sections.ts` — the table, plus `SECTION_GROUPS` (page ordering).
- `components/` — `ProfileHeader`, `CompletionCard`, `SectionList`, `SectionFormModal`,
  `VerificationBadge`, `BiographyPanel`, `PhotoManager`, `HistoryTab`.

## Contract facts the UI must not break

- A `403` is routine — only `/me/biography/` is ownership-authorized. Sections explain
  and name the key; they never render a control that always fails.
- No section supports DELETE. No delete control exists.
- Editing a **verified** record silently un-verifies it — warned before the save.
  `partially_verified` does not revert; a verified _legal name_ is refused outright.
- Completion uses `toSubjectCompletion`, never the raw percentage: `review_status` is
  HR's, so the raw number caps at 89% for a fully diligent user.
- Photo "retire" keeps both the row and the file. Not deletion.
