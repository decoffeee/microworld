/**
 * The policy registry's seven read-only shapes, typed verbatim from
 * `docs/api-contracts/policy_engine.md` ("Models" + "Enums") — itself synced
 * from `docs/backend/policy_engine/`. Nothing here adds or drops a field.
 *
 * `policy_engine` §"Deviations": endpoints are addressed by **`permission_key`**,
 * not a UUID, and the dots are part of one URL segment — every function that
 * takes one sends it unescaped (`policy.api.ts`).
 */

export interface PolicyApplication {
  id: string;
  key: string;
  display_name: string;
  description: string;
  current_version: string;
  is_active: boolean;
  is_deprecated: boolean;
  created_at: string;
  updated_at: string;
}

/**
 * `GET /policy/apps/<app_key>/` only — retrieve-only extras.
 *
 * `policy_models` is a **gap, not a contract field**: the digest's Models
 * section defines six shapes and `PolicyModel` is not one of them — "Gaps &
 * assumptions" #3 says so explicitly ("No endpoint exposes `PolicyModel`
 * directly — models are visible only nested inside the application-detail
 * response"), and never gives it a shape at all. `PolicyModel` below is this
 * module's own minimal placeholder — the two things the drawer needs to list a
 * model — not a wire type. See `docs/AI.md`.
 */
export interface PolicyApplicationDetail extends PolicyApplication {
  policy_models: PolicyModel[];
  endpoints: PolicyEndpoint[];
}

/** Not in the digest. See the docblock on `PolicyApplicationDetail`. */
export interface PolicyModel {
  key: string;
  display_name: string;
}

export interface PolicyEndpoint {
  id: string;
  application_key: string;
  model_key: string;
  key: string;
  permission_key: string;
  http_method: string;
  route_pattern: string;
  operation_type: OperationType;
  display_name: string;
  risk_level: RiskLevel;
  current_version: string;
  is_internal: boolean;
  is_dependency_root: boolean;
  is_active: boolean;
  is_deprecated: boolean;
  // The six retirement fields — null/empty for a fully active endpoint.
  deprecated_at: string | null;
  disabled_at: string | null;
  sunset_at: string | null;
  replaced_by_permission_key: string;
  removal_ticket: string;
  removal_reason: string;
}

/** Returned nested as `data[].groups[].permissions[]` from the tree endpoint. */
export interface PermissionTreeNode {
  key: string;
  label: string;
  operation: OperationType;
  description: string;
  risk_level: RiskLevel;
  is_sensitive: boolean;
  is_active: boolean;
  is_deprecated: boolean;
  deprecated_at: string | null;
  disabled_at: string | null;
  sunset_at: string | null;
  replaced_by_permission_key: string;
  removal_ticket: string;
  removal_reason: string;
  /** Forward and bidirectional required permission keys. */
  dependencies: string[];
}

export interface PermissionTreeGroup {
  key: string;
  label: string;
  permissions: PermissionTreeNode[];
}

export interface PermissionTreeApp {
  app: string;
  groups: PermissionTreeGroup[];
}

export interface PolicyDependencyEdge {
  /** Yes, the double underscore is the real field name. */
  target_endpoint__permission_key: string;
  dependency_type: DependencyType;
  enforcement_mode: EnforcementMode;
  reason: string;
}

/**
 * `GET /policy/endpoints/<key>/dependencies/` — an **object, not an array**.
 *
 * `forward` = what this endpoint requires ("This needs"). `backward` = what
 * would break if this endpoint were removed ("Would break") — §7's warning
 * label, used verbatim by `dependency-panel`.
 */
export interface PolicyDependencies {
  forward: PolicyDependencyEdge[];
  backward: PolicyDependencyEdge[];
}

export interface PolicyEndpointVersion {
  id: string;
  permission_key: string;
  version: string;
  route_pattern: string;
  http_method: string;
  operation_type: OperationType;
  /** Opaque JSON. Its internal keys are NOT contractually pinned. */
  snapshot: Record<string, unknown>;
  /** Derived, not stored: true iff `version === the endpoint's current_version`. */
  is_current: boolean;
  is_deprecated: boolean;
  created_at: string;
}

export interface PolicyChangeLog {
  id: string;
  application_key: string;
  permission_key: string;
  change_type: ChangeType;
  summary: string;
  reason: string;
  created_by_type: CreatedByType;
  created_by_identifier: string;
  branch_name: string;
  based_on_commit_sha: string;
  migration_reference: string;
  created_at: string;
}

export type OperationType =
  "create" | "read" | "list" | "update" | "delete" | "custom";

export type RiskLevel = "low" | "medium" | "high" | "critical";

export type DependencyType =
  "requires" | "implies" | "conflicts_with" | "revokes_with" | "suggests";

export type EnforcementMode =
  "strict" | "warning" | "manual_review" | "metadata_only";

/** 14 values. */
export type ChangeType =
  | "created"
  | "updated"
  | "bug_fix"
  | "security_fix"
  | "route_changed"
  | "method_changed"
  | "dependency_added"
  | "dependency_removed"
  | "category_changed"
  | "deprecated"
  | "removed"
  | "restored"
  | "breaking_change"
  | "metadata_update";

export type CreatedByType = "human" | "ai" | "system";
