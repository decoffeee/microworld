# AI Map

## App purpose

`gunaso` is the **staff portal** of a citizen grievance registry — the surface a
registry clerk at the Ministry of Home Affairs works all day. It is not an admin
console for the product: a separate Gunaso administrator console is planned, and
`/admin` is deliberately left free for it.

There is a real backend (`.backend/gunaso`, Django + DRF, 13 apps / 297
endpoints under `/api/v1/`) but **nothing here calls it yet**. Every module has
its real data layer — typed DTOs, `createQueryKeys`, `useQuery` / `useAppMutation`,
loading and error states — with the fetch function bodies returning fixtures
behind a documented seam. Going live is a body swap per function.

## Read by task type

| Task                | Read first                                         | Then inspect                     |
| ------------------- | -------------------------------------------------- | -------------------------------- |
| Edit visual design  | `usage-doc/ui/theme.md` — the shared design system | `.claude/DESIGN.md`              |
| Add a component     | `@peppermint/ui` exports, `docs/packages/ui.md`    | target component folder          |
| Add a module        | this file → "Modules"                              | `modules/<group>/<name>/`        |
| Add query/mutation  | `usage-doc/admin/primitives.md`                    | module `.hooks.ts`               |
| Add a column/action | `usage-doc/admin/columns.md`, `actions.md`         | module `.columns.tsx`            |
| Edit state          | this file → "State ownership"                      | relevant store/context/hook      |
| Edit a route        | this file → "Routes"                               | `app/` re-export + target module |
| Touch the providers | `usage-doc/ui/AppWrapper.md`                       | `layouts/root-layout/`           |
| Wire a real API     | this file → "The fixture seam"                     | the module's `.api.ts`           |

## Routes

`app/` files are **re-exports only**. No logic lives there.

| Route                                 | Renders                                                       |
| ------------------------------------- | ------------------------------------------------------------- |
| `/sign-in`                            | `modules/core/auth` → `ModuleSignIn`                          |
| `/password-renewal`                   | `modules/core/auth` → `ModulePasswordRenewal`                 |
| `/`                                   | `modules/core/dashboard`                                      |
| `/registry`                           | `modules/core/registry`                                       |
| `/registry/new`                       | `…/registry/pages/new`                                        |
| `/registry/[id]/edit`                 | `…/registry/pages/edit`                                       |
| `/search`                             | `modules/core/search`                                         |
| `/settings`                           | `modules/core/settings`                                       |
| `/complaints/[id]` _(layout)_         | `modules/complaints/workspace` → `LayoutComplaintWorkspace`   |
| `/complaints/[id]`                    | `…/workspace/pages/overview`                                  |
| `/complaints/[id]/classification`     | `…/workspace/pages/classification`                            |
| `/complaints/[id]/duplicates`         | `…/workspace/pages/duplicates`                                |
| `/complaints/[id]/communications`     | `…/workspace/pages/communications`                            |
| `/complaints/[id]/communications/new` | `…/workspace/pages/communications-new`                        |
| `/complaints/[id]/attachments`        | `…/workspace/pages/attachments`                               |
| `/complaints/[id]/forwarding`         | `…/workspace/pages/forwarding`                                |
| `/complaints/[id]/history`            | `…/workspace/pages/history`                                   |
| `/attachments/[attachmentId]`         | `modules/complaints/attachment-detail`                        |
| `/forwarding/[eventId]`               | `modules/forwarding/handoff` → `ModuleForwardingDetail`       |
| `/forwarding/[eventId]/preview`       | `modules/forwarding/handoff` → `ModuleForwardingPreview`      |
| `/duplicates/groups/[code]`           | `modules/duplicates/group-detail`                             |
| `/notifications/new`                  | `modules/notifications/compose` → `ModuleNotificationCompose` |
| `/notifications/[id]`                 | `modules/notifications/compose` → `ModuleNotificationDetail`  |
| `/queues/unclassified`                | `modules/queues/unclassified`                                 |
| `/queues/candidates`                  | `modules/queues/candidates`                                   |
| `/queues/forwarding`                  | `modules/queues/forwarding`                                   |
| `/queues/notifications`               | `modules/queues/notifications`                                |
| `/queues/supplements`                 | `modules/queues/supplements`                                  |
| `/queues/scanning`                    | `modules/queues/scanning`                                     |

Everything except the two auth routes sits inside the `(staff)` route group, whose
`layout.tsx` re-exports `LayoutStaff` — the `AdminShell` chrome **and** the
authentication gate.

**There is no `/dashboard`.** Today's figures and the overall board answer one
question between them, so they are one page at `/`. Do not re-add a second nav
row for "Today".

**There is no `/admin`.** That prefix belongs to the future administrator console.

## Modules

| Group           | Module              | Type      | Route                                          |
| --------------- | ------------------- | --------- | ---------------------------------------------- |
| `core`          | `auth`              | MultiPage | `/sign-in`, `/password-renewal`                |
| `core`          | `dashboard`         | Contained | `/`                                            |
| `core`          | `registry`          | MultiPage | `/registry` + `new` / `edit`                   |
| `core`          | `search`            | Contained | `/search`                                      |
| `core`          | `settings`          | Contained | `/settings`                                    |
| `core`          | `demo`              | —         | placeholder; delete when nothing re-exports it |
| `complaints`    | `workspace`         | MultiPage | `/complaints/[id]` + 7 tabs                    |
| `complaints`    | `attachment-detail` | Contained | `/attachments/[id]`                            |
| `forwarding`    | `handoff`           | MultiPage | `/forwarding/[eventId]` (+ preview)            |
| `duplicates`    | `group-detail`      | Contained | `/duplicates/groups/[code]`                    |
| `notifications` | `compose`           | MultiPage | `/notifications/new`, `/notifications/[id]`    |
| `queues`        | six modules         | Contained | `/queues/*`                                    |

Several modules carry their own `docs/AI.md`. Read it before touching them.

## The complaint workspace — the spine

`modules/complaints/workspace/` is the app's centre. Seven tabs over one record;
**a complaint is never _in_ another module, only seen from another angle.**

`workspace.tsx` is rendered by the `complaints/[id]` **segment layout**, so the
header and the tab bar mount once and survive every tab navigation. Each tab
panel is its own route under `pages/`, and calls `useComplaint(id)` — React Query
dedupes it onto the shell's request, which is what keeps the header's status chip
and a tab's own reading of the status from ever disagreeing.

The shell owns three states every tab inherits: **loading**, **not-found**, and
**request-failed**. Do not repeat them in a tab, and do not add a second
`ModuleErrorBoundary` — the shell wraps each panel already. Tabs also get no
padding of their own; the shell pads.

`workspace.constants.ts` holds the transition map. `availableStatusMoves(status)`
computes the offered moves; never build a status picker from the enum.

## Authentication

| Path                                    | Role                                          |
| --------------------------------------- | --------------------------------------------- |
| `modules/core/auth/`                    | sign-in, forced renewal, session hooks        |
| `stores/authStore.ts`                   | the session, in memory only                   |
| `lib/api.ts`                            | the four auth callbacks on the Axios instance |
| `layouts/staff-layout/staff-layout.tsx` | the gate                                      |

Three things that look like bugs and are not:

- **The token store has no `persist` middleware.** A refresh token in
  `localStorage` makes every XSS a permanent session theft, and this application
  holds citizens' confidential identities. A reload signing the operator out is
  the accepted trade; the fix when it stops being acceptable is an HttpOnly
  cookie set by the backend — which the API already supports — not `localStorage`.
- **The refresh is single-flight, and that is correctness, not optimisation.**
  The backend reads two concurrent refreshes of one token as a **replay** and
  revokes the whole session. `configureApiClient` serialises them; never add a
  second refresh path.
- **`mustChangePassword` is enforced by the portal, not the server.** The API
  will serve every endpoint to a flagged account. `useSignIn` routes on it and
  `LayoutStaff` re-checks it; removing either opens the whole portal to an
  account holding a password an administrator typed.

Nothing decodes a token to decide liveness. Every access token names a
server-side session row, and a token whose `exp` is still in the future can still
be rejected because that row was revoked, expired, or displaced by a sixth
sign-in. The only authority is a 401.

## The fixture seam

Two layers, and the distinction matters:

| Path                            | Role                                                         |
| ------------------------------- | ------------------------------------------------------------ |
| `lib/fixtures/`                 | the **shared seed** — complaints, people, bodies, vocabulary |
| `modules/**/<name>.fixtures.ts` | that module's projection of the seed into its DTOs           |
| `modules/**/<name>.api.ts`      | **the integration seam** — real functions, stubbed bodies    |

The seed exists because ~20 modules render slices of the same records. Without
it a queue would count complaints the registry has never heard of and every
cross-link in the portal would dead-end.

**Only a `.fixtures.ts` may import `lib/fixtures/`.** A component, a hook, or an
`.api.ts` reaching into it is the seam leaking, and it is what makes "swap the
body and delete the fixtures" stop being true.

There is **no mock server and no artificial latency**, deliberately: a fake delay
would make the loading states look better than they will behave.

**Going live:** run `/sync-api gunaso <domain>` first — the DTOs are the
frontend's proposal, not a contract digest — then swap each `.api.ts` body for
its documented call and delete the module's `.fixtures.ts`. Delete
`lib/fixtures/` when the last one goes.

## Layout

| Path                                            | Role                                                           |
| ----------------------------------------------- | -------------------------------------------------------------- |
| `layouts/root-layout/root-layout.tsx`           | the `<html>` document. **Server Component**                    |
| `layouts/root-layout/components/app-providers/` | the `"use client"` boundary; renders `AppWrapper`              |
| `layouts/staff-layout/`                         | portal chrome + auth gate — `AdminShell`. **Client Component** |

`staff-layout.navigation.ts` holds the nav config as data. `staff-layout.hooks.ts`
derives the header trail from the same config, so adding a route to the nav gives
it a breadcrumb for free; routes that are not nav rows get an explicit entry in
`EXTRA_CRUMBS`.

**Two queues are deliberately off the rail** — supplements and files awaiting
inspection. Neither is work this operator can clear; both are things they read
while an administrator decides. They are reached from the dashboard, where they
read as status rather than as a promise of work.

A nav **group expands but does not navigate** — a group needing its own page gets
an "Overview" child. See `usage-doc/admin/AdminShell.md`.

## The client boundary — read before editing the layout

`@peppermint/ui` carries `"use client"` on its barrel, so **every value imported
from it in a Server Component is a client-reference proxy, not the real value.**

Consequences, all of which have already bitten once:

- Anything calling `Modal.extend()` or `createTheme()` at module scope is
  client-only; on the server it throws `TypeError: c.Modal.extend is not a
function` and fails the build. This is why the shared theme is applied inside
  `AppWrapper`, below the client boundary, and never imported into a layout.
- `root-layout.tsx` imports `DEFAULT_COLOR_SCHEME` from
  `@/config/theme/colorScheme`, whose only `@peppermint/ui` import is a type,
  which is erased at compile time.
- `mantineHtmlProps` is plain data, so it cannot be spread in a Server
  Component. Its two attributes are written out literally on `<html>`.
- **Compound sub-components are a read, not a render.** `<List.Item>` in a
  Server Component reads `.Item` off the proxy and gets `undefined`, failing
  the build with `Element type is invalid`.

Rule of thumb: in a Server Component, `@peppermint/ui` may only be **rendered**
(components), never **read** (objects, helpers, functions).

## Padding is the page's job

`AdminShell` gives `AppShell.Main` **no padding**, and makes it a flex column.

- An ordinary content page wraps itself: `<Stack gap="lg" p="md">`.
- A full-bleed surface passes nothing — `DataTableShell`, `FormShell`.
- A page that fills the viewport takes the height with `flex: 1` and
  `minHeight: 0`, never `height: 100%`.
- A workspace **tab** passes nothing: the shell already padded.

A route rendering a `DataTableShell` must `import "@peppermint/ui/styles/datatable.css"`
— `AppWrapper` loads the core Mantine sheets but not that one.

## State ownership

| Kind                | Where                                          |
| ------------------- | ---------------------------------------------- |
| Server/async data   | React Query — provider mounted by `AppWrapper` |
| Global client state | Zustand — `stores/authStore.ts`                |
| Scoped subtree      | React Context — `context/` (empty; none yet)   |
| Local               | `useState`                                     |

## Shared components

`components/` holds what three or more modules need. A component used by one
module belongs in that module's `components/` folder — this is not a tidy-up bin.

| Component                                 | Owns                                               |
| ----------------------------------------- | -------------------------------------------------- |
| `ComplaintStatusChip` + `COMPLAINT_TONES` | one vocabulary for eleven statuses                 |
| `BsDate`                                  | one instant in both calendars, BS leading          |
| `RedactedField`                           | "nothing on file" vs "not allowed to see it"       |
| `AppendOnlyTrail`                         | read-only history: no edit, native order, no total |
| `PollingNotice` + `usePollingInterval`    | backing-off polls that stop at terminal states     |

## Design docs

The app has **no theme of its own**. `peppermintTheme` in `@peppermint/ui` is the
design system for every app in the repo, and `AppWrapper` applies it with no
`theme` prop passed. Full reference: `usage-doc/ui/theme.md`. `config/theme/`
holds only `DEFAULT_COLOR_SCHEME`.

The shared theme sets **Modal body padding to `0`** app-wide. Modal content
restores its own padding on a structural wrapper (`Box`, `Stack`, `Modal.Section`
with a `p` prop) — never via the modal's `styles`. `modals.openConfirmModal` is
the exception and uses `styles.inner`.

## Rules the whole portal encodes

These come from the UX flows and are the reason this is not plain CRUD. Breaking
one is a correctness bug, not a style change.

1. **Actions derive from state, never from an enum.** Status pickers, verdicts and
   lifecycle controls are computed against a transition map.
2. **Affordances read derived booleans; chips read the honest field.** `isSafe`
   decides whether a button exists, `isCertifiedClean` decides what the badge
   claims, `isPubliclyVisible` decides what a complainant sees — never `status`.
   A file released over an infected verdict is usable and is _never_ badged clean.
3. **Absent, not disabled.** A control the operator cannot use is not rendered.
   Probing an identity reveal is itself recorded.
4. **Reason with a 10-character minimum**, required whenever the _current_ status
   is `closed` or `resolved` — easy to get backwards.
5. **Irreversible acts are confirmations, not saves.** Register discloses the
   tracking credential exactly once and no endpoint can reissue it.
6. **Nothing is ever merged or deleted.** Duplicate grouping links; unlink keeps
   the row. The words "merge" and "delete" appear nowhere on those screens.
7. **History is append-only and read-only.** Native order preserved, no total —
   an administrator sees rows omitted for staff.
8. **Waiting is calm.** Pollers back off and stop; worker health is inferred and
   shown as a quiet notice. A queue at zero reads as calm, not as a red badge.
9. **Search matches public ID and title only** — never identity — and says so.
10. **One filter, one value.** Two statuses are two requests merged client-side.

## Do not do

- Do not scan the full app.
- Do not put logic in `app/` — re-exports only.
- Do not import `@mantine/*` directly; go through `@peppermint/ui`.
- Do not import `@peppermint/api-client` outside `lib/api.ts`.
- Do not import `lib/fixtures/` outside a `.fixtures.ts`.
- Do not restate the shared theme in `config/theme/` — override on `AppWrapper`.
- Do not add `"use client"` to `app/layout.tsx` or `page.tsx`.
- Do not re-add padding to `AppShell.Main`; pad the page instead.
- Do not add a `/dashboard` route, a `/admin` route, or a second nav row for "Today".
- Do not give a second dashboard tile the `anchor` variant.
- Do not build a mock API — the seam is each module's `.api.ts`.
- Do not add identity or description to any search scope.
- Do not render a placeholder public ID for an unregistered draft.
- Do not add a `persist` middleware to `authStore`.
- Do not add a second `ModuleErrorBoundary` or page padding inside a workspace tab.
- Do not read a sub-component (`List.Item`, `Card.Section`) off a
  `@peppermint/ui` export in a Server Component.
