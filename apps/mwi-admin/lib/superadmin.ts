"use client";

import { useAuthStore } from "@/stores/authStore";

import { SUPERADMIN_PERMISSION_KEYS } from "@/config/superadmin.generated";

/**
 * The authority gate: **hide what the signed-in tier cannot use.**
 *
 * ## Why hiding, and not letting it 403
 *
 * `inventory` §3, about the eight structural deletes: *"An admin session gets
 * `PERMISSION_DENIED` (403) on those and **should not be shown the control at
 * all**."* `authenticate` §7 says the same about account management: *"an
 * admin-portal client **should not render account management at all** for an
 * admin session."*
 *
 * The reasoning is not politeness. A control that is visible and then refused
 * teaches the operator that the app is unreliable — they cannot tell a
 * permission boundary from a bug, and the next real failure gets the same shrug.
 * A control that was never there asks no question.
 *
 * It is also **not security**. The server is the boundary; this is the
 * interface telling the truth about it. Both have to be right.
 *
 * ## Why `superadmin` is not treated as "admin plus more"
 *
 * `core-INTEGRATION.md` §10 is blunt: *"`superadmin` is not a superset of
 * `admin`."* The store owner holds superadmin and does not run day-to-day
 * operations; an admin runs the store and manages no accounts. Business apps
 * will define their own tier rules as they ship — *"do not build navigation that
 * assumes tier inheritance."*
 *
 * So there is **no `hasAtLeast(tier)` here**, deliberately, and there never
 * should be — it is the shape that encodes the inheritance the contract denies.
 * The only comparison is against a specific named permission.
 *
 * ## The list is derived, never authored
 *
 * `config/superadmin.generated.ts` is written from the committed
 * `registry_export.json` by `scripts/generate-superadmin.mjs`. Nobody types a
 * permission key. See that script for why the derivation is a build step rather
 * than a runtime import of a 112 KB file.
 *
 * ## What this cannot answer
 *
 * The **policy registry API does not expose `requires_superadmin`** —
 * `PolicyEndpoint` carries `risk_level` and `is_sensitive` but not this flag
 * (open question 37). So the committed export is the only source, which is
 * exactly why this file reads a generated module and not `/policy/endpoints/…`.
 */

const SUPERADMIN_KEYS: ReadonlySet<string> = new Set(
  SUPERADMIN_PERMISSION_KEYS,
);

/**
 * Does this endpoint require `superadmin`?
 *
 * A plain function, not a hook — `.api.ts` files and column builders need it too,
 * and neither is in a render tree.
 *
 * An **unknown key returns `false`**, which is the safe direction here: the
 * consequence is showing a control the server may refuse, not hiding one that
 * works. The reverse default would hide a control from everybody the first time
 * a permission key was renamed, which is a silent feature removal.
 */
export function requiresSuperadmin(permissionKey: string): boolean {
  return SUPERADMIN_KEYS.has(permissionKey);
}

/**
 * Whether to render the control for this endpoint, for the signed-in user.
 *
 * ```tsx
 * const canDelete = useCanUse("inventory.department.delete");
 * // …
 * {canDelete && <DeleteAction />}
 * ```
 *
 * **While the session is still loading, this is `false`** — nothing renders
 * until the tier is known. A control that appears a frame late is unremarkable;
 * one that appears and then vanishes reads as a glitch, and on a destructive
 * action it is worse than that: it is a delete button the reader may already have
 * moved the pointer towards.
 */
export function useCanUse(permissionKey: string): boolean {
  const authority = useAuthStore((state) => state.user?.authority_type);
  if (!requiresSuperadmin(permissionKey)) return true;
  return authority === "superadmin";
}

/**
 * Is the signed-in user the store owner?
 *
 * For the two places that are gated by tier rather than by a single endpoint:
 * the `/accounts` route (**eleven** endpoints, all refused to an admin) and the
 * nav row that leads to it.
 *
 * Prefer `useCanUse` everywhere else. This one names a tier, and a tier named in
 * a component is a line that has to be revisited the day the backend answers
 * open question 1 and the real per-app split arrives. There should be few of
 * them, and they should be findable.
 */
export function useIsSuperadmin(): boolean {
  return useAuthStore((state) => state.user?.authority_type) === "superadmin";
}
