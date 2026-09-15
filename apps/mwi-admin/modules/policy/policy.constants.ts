import type { StatusToneMap } from "@peppermint/admin";

import type { ApiErrorDetails } from "@/lib/types";

import type {
  ChangeType,
  CreatedByType,
  DependencyType,
  EnforcementMode,
  RiskLevel,
} from "./policy.types";

/**
 * The registry's words, tones and error codes.
 *
 * `decisions.md` §1: this app's status sets are **word + icon + ink density,
 * red reserved** — never a fourth hue. `risk_level`'s four values map to the
 * app's three tone roles, exactly as `policy_engine` §"Columns / node content"
 * states it: `critical` → urgent-red, `high` → live-ink, `medium`/`low` →
 * settled-grey. Two API values collapse onto one tone (`medium`/`low`) because
 * the app has three tone roles for reasons, not four risk levels for reasons —
 * `decisions.md` §1's "three tones for thirty-two states" argument applies
 * here at a smaller scale.
 */
export const RISK_TONES = {
  critical: {
    label: "Critical",
    color: "red",
    description: "Bad news if misused.",
  },
  high: { label: "High", color: "ink", description: "On the hook." },
  medium: { label: "Medium", color: "gray" },
  low: { label: "Low", color: "gray" },
} satisfies StatusToneMap<RiskLevel>;

/**
 * §"Dependencies — the direction is the point": labelled in the digest's own
 * words, never "forward/backward", which tells the reader nothing.
 */
export const DEPENDENCY_DIRECTION_LABELS = {
  forward: "This needs",
  backward: "Would break",
} as const;

export const DEPENDENCY_TYPE_LABELS: Record<DependencyType, string> = {
  requires: "Requires",
  implies: "Implies",
  conflicts_with: "Conflicts with",
  revokes_with: "Revokes with",
  suggests: "Suggests",
};

export const ENFORCEMENT_MODE_LABELS: Record<EnforcementMode, string> = {
  strict: "Strict",
  warning: "Warning",
  manual_review: "Manual review",
  metadata_only: "Metadata only",
};

/** All 14 `change_type` values, from the digest's Enums section. */
export const CHANGE_TYPE_LABELS: Record<ChangeType, string> = {
  created: "Created",
  updated: "Updated",
  bug_fix: "Bug fix",
  security_fix: "Security fix",
  route_changed: "Route changed",
  method_changed: "Method changed",
  dependency_added: "Dependency added",
  dependency_removed: "Dependency removed",
  category_changed: "Category changed",
  deprecated: "Deprecated",
  removed: "Removed",
  restored: "Restored",
  breaking_change: "Breaking change",
  metadata_update: "Metadata update",
};

export const CREATED_BY_LABELS: Record<CreatedByType, string> = {
  human: "Human",
  ai: "AI",
  system: "System",
};

export const TREE_HEADING = "Policy registry";

export const TREE_LEAD =
  "What this API can do, and what it costs to change. Governance tooling, read-only.";

/**
 * §"The sentence this screen exists to carry" — every endpoint has a
 * permission key, and no view checks one yet. Stated once, near the tree, not
 * buried in a tooltip.
 */
export const NOT_YET_ENFORCED_NOTE =
  "Every endpoint below carries a permission key. None of them is enforced yet — this registry describes the permission surface; it does not gate a request.";

/** §"The tree is not the inventory". */
export const TREE_NOT_INVENTORY_NOTE =
  "This tree only shows endpoints mapped into a visible category. An endpoint with no mapping still exists in the registry and is reachable by its permission key, but will not appear here.";

export const INCLUDE_INACTIVE_LABEL = "Show retired permissions";

export const ALL_APPS_LABEL = "All applications";

// ─── Reading an error ────────────────────────────────────────────────────────

/** From the digest's Error codes table — nothing else is emitted. */
export type PolicyErrorCode =
  "NOT_FOUND" | "AUTHENTICATION_REQUIRED" | "PERMISSION_DENIED";

interface ApiErrorShape {
  response?: {
    status?: number;
    data?: { error?: { code?: string; details?: ApiErrorDetails } };
  };
  error?: { code?: string; details?: ApiErrorDetails };
}

export function policyErrorCode(error: unknown): PolicyErrorCode | undefined {
  const shape = error as ApiErrorShape | null | undefined;
  const code = shape?.response?.data?.error?.code ?? shape?.error?.code;
  return code as PolicyErrorCode | undefined;
}

export function policyErrorStatus(error: unknown): number | undefined {
  return (error as ApiErrorShape | null | undefined)?.response?.status;
}

/** Builds a rejection in the envelope's shape — used by the fixture server. */
export function POLICY_ERROR(
  code: PolicyErrorCode,
  status: number,
): Error & ApiErrorShape {
  const error = new Error(code) as Error & ApiErrorShape;
  error.error = { code, details: {} };
  error.response = { status, data: { error: { code, details: {} } } };
  return error;
}
