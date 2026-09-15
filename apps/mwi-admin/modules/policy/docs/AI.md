# Policy Module AI Map

## Purpose

**What this API can do, and what it costs to change** — governance tooling,
read-only. An applications rail beside a grouped permission tree, and a
detail page for one endpoint's dependencies, version history and change log.

The sentence this screen exists to carry: **every one of the registry's
endpoints carries a permission key, and no view in this app consults one
yet.** The registry _describes_ the permission surface; it does not gate a
request. `NOT_YET_ENFORCED_NOTE` states this on `/policy` itself, not in a
tooltip.

## Module type

`[CUSTOM]`. Read-only, addressed by `permission_key` (with dots, one URL
segment) rather than a UUID, and the primary surface is a grouped tree, not a
table — no admin shell fits that. Modelled on
`docs/backend/policy_engine/policy_engine_flows.md`, the backend's own
worked example — a capability inventory, not a UX spec, so the surface itself
follows `docs/requirements/mwi-admin.md` and `docs/design/decisions.md` §2/§6,
not the flow file's screen names verbatim.

## Routes

| Route                     | `app/` file                                   | Renders              |
| ------------------------- | --------------------------------------------- | -------------------- |
| `/policy`                 | `app/(admin)/policy/page.tsx`                 | `ModulePolicy`       |
| `/policy/[permissionKey]` | `app/(admin)/policy/[permissionKey]/page.tsx` | `ModulePolicyDetail` |

**The dynamic segment is never encoded or decoded by this module.**
`policy_engine` §"The route param has dots in it": `authenticate.user.delete`
travels as one raw URL segment. `useParams<{ permissionKey: string }>()` gives
it back unescaped, and every route built from a permission key uses a bare
template literal — never `encodeURIComponent`. If a lint rule or a future
refactor adds one, every multi-segment key (all of them) breaks silently
against the fixtures and loudly against the real API.

**There are exactly two places that build such a route**, and neither is the
tree:

| Where                                       | How                                       |
| ------------------------------------------- | ----------------------------------------- |
| `policy.tsx` (two `router.push` call sites) | navigation, from the tree and the drawer  |
| `components/dependency-panel` (an `href`)   | the one real `<Link>` to another endpoint |

`permission-tree.tsx` and `app-detail-drawer.tsx` build **no URL at all** —
they raise `onActivate(key)` / `onOpenEndpoint(key)` and `policy.tsx` owns the
navigation. That is deliberate (one place decides what activating a node
means), and it is why this rule has two sites to audit rather than four.

## Files

| File                              | Holds                                                                                   |
| --------------------------------- | --------------------------------------------------------------------------------------- |
| `policy.tsx`                      | `/policy` — the rail + tree host, and the "not yet enforced" note                       |
| `pages/detail/policy-detail.tsx`  | `/policy/[permissionKey]` — header + three tabs                                         |
| `policy.types.ts`                 | The seven contract shapes verbatim, plus `PolicyModel` (see risk 1)                     |
| `policy.constants.ts`             | `RISK_TONES`, dependency/change-type/created-by labels, error codes                     |
| `policy.keys.ts`                  | `createQueryKeys` × 6 — array form only                                                 |
| `policy.api.ts`                   | The API seam. Real signatures, stubbed bodies, the `api.*` call in each docblock        |
| `policy.fixtures.ts`              | The stand-in server. Seeded from `registry_export.json` — see risk 2. Delete on go-live |
| `policy.hooks.ts`                 | One `useQuery` per read shape. No mutations exist and none should be added              |
| `policy.columns.tsx`              | The changelog table's columns — the only sub-resource a `DataTableShell` fits           |
| `components/permission-tree/`     | The `role="tree"` widget — roving-tabindex keyboard nav, see risk 3                     |
| `components/app-rail/`            | The paginated applications sidebar                                                      |
| `components/app-detail-drawer/`   | `GET /policy/apps/<key>/` — models + endpoints                                          |
| `components/endpoint-header/`     | Key, method/route, risk, **SA** badge, retirement banner                                |
| `components/dependency-panel/`    | `{ forward, backward }` as two labelled sections — see risk 4                           |
| `components/version-history-tab/` | Most-recent-first, `snapshot` as raw JSON behind a twisty                               |
| `components/change-log-tab/`      | The one paginated sub-resource — `DataTableShell`                                       |

## Known risks — read before editing

**1. `PolicyModel` is not a contract type.** `policy_engine.md` §"Gaps &
assumptions" #3: _"No endpoint exposes `PolicyModel` directly — models are
visible only nested inside the application-detail response,"_ and the digest
never gives it a shape at all. `policy.types.ts`'s `PolicyModel` (`{ key,
display_name }`) is this module's own placeholder — the two things
`app-detail-drawer.tsx` needs — not a wire type. If the digest is ever synced
again with a real `PolicyModel` shape, replace this placeholder rather than
extending it.

**2. The fixture is a curated 25-endpoint subset of the real 130, with three
flagged divergences.** Every `permission_key`, `risk_level`,
`requires_superadmin`, `route_pattern` and forward dependency is copied from
`docs/backend/_project/registry_export.json` — except:

- `inventory.department.delete`'s `risk_level` is bumped `"high"` →
  `"critical"`. The real export has **zero** `critical` rows; this one exists
  so the tone is not dead code. `requires_superadmin: true` on it is real.
- `authenticate.mfa.disable` is `is_active: false` — the export carries no
  `is_active` field on any endpoint at all, so this is no more invented than
  any other endpoint's retirement fields, but it is the one chosen to make
  `?include_inactive=true` visible in the UI.
- `audit.event.facets` is `is_deprecated: true` **and excluded from the
  tree** — the concrete instance of `policy_engine` §"The tree is not the
  inventory." Reachable only via `GET /policy/endpoints/audit.event.facets/`
  or the Audit app's detail drawer, never via tree browsing. **Do not add it
  back to the tree** — that would erase the one thing this fixture exists to
  demonstrate.

`inventory.category.list` / `inventory.attribute.list` / `inventory.brand.list`
/ `inventory.department.update` are pattern-completed from the confirmed
`department.list` shape, not independently read from the export — flagged
inline in `policy.fixtures.ts`.

**3. The tree's keyboard contract is real, not decorative, and the two levels
that are interactive are deliberate.** `role="tree"` → category `role="treeitem"`
(expandable) → permission `role="treeitem"` (leaf, activates on Enter/Space).
The **app** heading is plain text, not a `treeitem` — app filtering happens in
the rail, not in the tree, so it is not part of the tree's own keyboard
surface. `permission-tree.utils.ts`'s `flattenTree` is the single source both
rendering and `ArrowUp`/`ArrowDown`/`Home`/`End` read from; changing how a
category's children are computed without updating `flattenTree` breaks
keyboard nav silently (visually correct, unreachable by keyboard).

**4. `PolicyDependencies` is `{ forward, backward }`, and `backward` is
computed, never authored.** `dependency-panel.tsx` renders two sections
labelled **"This needs"** and **"Would break"** — `policy_engine` §"the
direction is the point," the digest's own words, not "forward/backward."
`policy.fixtures.ts`'s `getEndpointDependencies` derives `backward` by
scanning every other seeded endpoint's `forward` array for an edge naming the
requested key — there is no separate "backward" seed table, and adding one
would create two sources of truth for one relationship the real API also
derives server-side.

**5. `requires_superadmin` is not on any policy response — it is a join
against `lib/superadmin.ts`, and it must never disagree with that file.**
`policy_engine.md`'s big warning box says it outright: `PolicyEndpoint`
carries `risk_level` / `is_internal` / `is_dependency_root`; `PermissionTreeNode`
carries `is_sensitive`, a **different** field. The **SA** badge in
`permission-tree.tsx` and `endpoint-header.tsx` both call
`requiresSuperadmin(key)` from `@/lib/superadmin` — the same function
`useCanUse` is built on, reading the same generated
`config/superadmin.generated.ts`. **This screen is the one place the
superadmin-only set becomes discoverable to a human**, and it does so from a
committed file, not a response field. If this screen and `lib/superadmin.ts`
ever disagree about a key, `lib/superadmin.ts` is the one gating real
controls elsewhere in the app — treat _that_ as correct and fix this
screen's data, never the reverse.

**6. There is no mutation anywhere in this module, and none should be
added.** `policy_engine.md`: _"7 endpoints, all this app's, all
read-only."_ A revoke/grant action referenced by
`policy_engine_flows.md`'s "Warn before revoking a permission" flow belongs to
a future permissions app, explicitly out of scope
(`policy_engine_flows.md` → "Cross-app dependencies"). A write control here
would be a lie about what this API can do.

**7. Only the apps list and the changelog paginate.** `policy.api.ts` and
`policy.fixtures.ts` translate an out-of-range `?page=` 404 into an empty page
for both, the same `isPageOutOfRange` pattern `customers.api.ts` uses. The
other five reads (`getApplication`, `getPermissionTree`, `getEndpoint`,
`getEndpointDependencies`, `getEndpointVersions`) are bare, unpaginated calls
— do not wrap them in `listParams`.

**8. Three panes on a phone.** A rail beside a tree beside (on the detail
route) a tab strip is the hardest layout in this phase to collapse. `/policy`
stacks the rail above the tree below `sm` (`Grid.Col` spans, the same
`TypesTab` pattern `catalogue/taxonomy` already uses); `/policy/[key]` never
has more than one pane at a time, so it needs no equivalent collapse.

## What not to touch

- `audit.event.facets`'s `omitFromTree: true` in `policy.fixtures.ts` — risk 2.
- The computed (never authored) `backward` derivation — risk 4.
- The `requiresSuperadmin` join, and its source of truth direction — risk 5.
- The absence of a mutation hook or a write control — risk 6.
- `flattenTree` as the single source for both rendering and keyboard order —
  risk 3.
