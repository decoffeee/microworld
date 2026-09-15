import { POLICY_ERROR } from "./policy.constants";
import type {
  ChangeType,
  CreatedByType,
  OperationType,
  PermissionTreeApp,
  PermissionTreeNode,
  PolicyApplication,
  PolicyApplicationDetail,
  PolicyChangeLog,
  PolicyDependencies,
  PolicyDependencyEdge,
  PolicyEndpoint,
  PolicyEndpointVersion,
  PolicyModel,
  RiskLevel,
} from "./policy.types";

/**
 * The stand-in server for `policy.api.ts`. The only file in this module that
 * knows the data is fabricated — **delete it in the same commit** the real
 * `api.*` calls go in (Phase 10).
 *
 * ## Seeded from the real registry, not invented
 *
 * Every `permission_key`, `app_key`, `category_key`, `risk_level`,
 * `requires_superadmin`, `route_pattern`, `http_method` and forward
 * `dependencies` entry below is copied from the committed
 * `docs/backend/_project/registry_export.json` — the backend's own export, 130
 * endpoints across 7 apps. This file seeds **25** of them across **4** apps
 * (`audit`, `authenticate`, `inventory`, `policy_engine`) — a readable subset,
 * not a mirror, chosen to exercise: multiple categories per app
 * (`authenticate` has two), both `risk_level` extremes, four
 * `requires_superadmin: true` rows, and the tree/inventory gap the digest
 * warns about (below).
 *
 * `inventory.category.list` / `inventory.attribute.list` / `inventory.brand.list`
 * / `inventory.department.update` were **not independently read** from the
 * export — they follow the exact list/update pattern already confirmed for
 * `inventory.department.*` (root, low risk, empty deps for the list; forward
 * dependency on the list for the others), so they are pattern-completed rather
 * than copied. Every other row was read directly.
 *
 * ## Three deliberate divergences from the real values, each flagged inline
 *
 * 1. **`inventory.department.delete`'s `risk_level` is bumped to `"critical"`.**
 *    The real export has it at `"high"` — searching the full export for
 *    `risk_level: "critical"` returns **zero rows**; nothing in the current
 *    registry reaches the fourth value. The brief asks this screen to exercise
 *    "both `risk_level` extremes", so this one row is overridden, clearly
 *    marked below, so the `critical` tone is not dead code. Its
 *    `requires_superadmin: true` is real.
 * 2. **`authenticate.mfa.disable` is marked `is_active: false`.** The static
 *    export carries no `is_active`/`is_deprecated`/retirement fields at all —
 *    those exist only on the live `PolicyEndpoint` response, so *every* row's
 *    values for them are fixture-authored, not just this one. This row
 *    exercises `?include_inactive=true` concretely.
 * 3. **`audit.event.facets` is deprecated (`is_deprecated: true`,
 *    `replaced_by_permission_key: "audit.event.list"`) and excluded from the
 *    tree.** §"The tree is not the inventory": a registered endpoint with no
 *    category mapping is silently absent from the tree though it still exists
 *    in the registry. This is that row, made concrete — reachable by
 *    `GET /policy/endpoints/audit.event.facets/` and from the Audit app's
 *    detail drawer, never from the tree.
 *
 * `PolicyModel` has no defined shape in the digest at all (see
 * `policy.types.ts`), so `policy_models` below is this module's own
 * placeholder — the distinct `model_key`s an app's endpoints carry, titled.
 *
 * ## No artificial latency
 *
 * `docs/AI.md → What exists today`: exactly as generous as the endpoint and no
 * more. These are plain array lookups.
 */

// ─── Seed data ────────────────────────────────────────────────────────────────

interface SeedEndpoint {
  permission_key: string;
  app_key: string;
  model_key: string;
  endpoint_key: string;
  display_name: string;
  description: string;
  http_method: string;
  route_pattern: string;
  operation_type: OperationType;
  risk_level: RiskLevel;
  version: string;
  category_key: string;
  category_label: string;
  is_dependency_root: boolean;
  requires_superadmin: boolean;
  /** `[targetPermissionKey, reason]` — always `dependency_type: "requires"`,
   * `enforcement_mode: "strict"` in every real edge this subset samples. */
  forward: [string, string][];
  is_sensitive: boolean;
  is_active: boolean;
  is_deprecated: boolean;
  deprecated_at: string | null;
  sunset_at: string | null;
  replaced_by_permission_key: string;
  removal_ticket: string;
  removal_reason: string;
  /** Absent from the tree — §"The tree is not the inventory", made concrete. */
  omitFromTree?: boolean;
}

const NEVER = {
  is_active: true,
  is_deprecated: false,
  deprecated_at: null,
  sunset_at: null,
  replaced_by_permission_key: "",
  removal_ticket: "",
  removal_reason: "",
};

const SEED_ENDPOINTS: SeedEndpoint[] = [
  // ─── audit ───────────────────────────────────────────────────────────────
  {
    permission_key: "audit.event.list",
    app_key: "audit",
    model_key: "event",
    endpoint_key: "event-list",
    display_name: "List Audit Events",
    description:
      "List, search, and filter the central audit log (Admin/Superadmin).",
    http_method: "GET",
    route_pattern: "/api/v1/audit/events/",
    operation_type: "list",
    risk_level: "medium",
    version: "1.1.0",
    category_key: "audit_review",
    category_label: "Audit Review",
    is_dependency_root: true,
    requires_superadmin: false,
    forward: [],
    is_sensitive: false,
    ...NEVER,
  },
  {
    permission_key: "audit.event.read",
    app_key: "audit",
    model_key: "event",
    endpoint_key: "event-read",
    display_name: "View Audit Event",
    description: "Retrieve a single audit event by id (Admin/Superadmin).",
    http_method: "GET",
    route_pattern: "/api/v1/audit/events/<event_id>/",
    operation_type: "read",
    risk_level: "low",
    version: "1.1.0",
    category_key: "audit_review",
    category_label: "Audit Review",
    is_dependency_root: false,
    requires_superadmin: false,
    forward: [
      [
        "audit.event.list",
        "Reading one event is meaningful only alongside list access.",
      ],
    ],
    is_sensitive: false,
    ...NEVER,
  },
  {
    permission_key: "audit.event.facets",
    app_key: "audit",
    model_key: "event",
    endpoint_key: "event-facets",
    display_name: "List Audit Filter Values",
    description:
      "Return the distinct app, action, entity type, and actor type values present in the audit log, for populating the log screen's filter controls (Admin/Superadmin).",
    http_method: "GET",
    route_pattern: "/api/v1/audit/events/facets/",
    operation_type: "custom",
    risk_level: "low",
    version: "1.0.0",
    category_key: "audit_review",
    category_label: "Audit Review",
    is_dependency_root: false,
    requires_superadmin: false,
    forward: [
      [
        "audit.event.list",
        "Filter values exist only to narrow the list; they are useless without it.",
      ],
    ],
    is_sensitive: false,
    is_active: true,
    // Divergence 3 — see the module docblock above.
    is_deprecated: true,
    deprecated_at: "2026-08-01T00:00:00Z",
    sunset_at: "2026-12-01T00:00:00Z",
    replaced_by_permission_key: "audit.event.list",
    removal_ticket: "GOV-118",
    removal_reason:
      "Filter values are now embedded in the list response's meta; a standalone facets call is redundant.",
    omitFromTree: true,
  },

  // ─── authenticate ────────────────────────────────────────────────────────
  {
    permission_key: "authenticate.session.login",
    app_key: "authenticate",
    model_key: "session",
    endpoint_key: "session-login",
    display_name: "Login",
    description:
      "Authenticate with username + password (+ device_id) and open a revocable session.",
    http_method: "POST",
    route_pattern: "/api/v1/auth/login/",
    operation_type: "custom",
    risk_level: "high",
    version: "1.0.0",
    category_key: "authentication",
    category_label: "Authentication",
    is_dependency_root: true,
    requires_superadmin: false,
    forward: [],
    is_sensitive: true,
    ...NEVER,
  },
  {
    permission_key: "authenticate.session.list",
    app_key: "authenticate",
    model_key: "session",
    endpoint_key: "session-list",
    display_name: "List Own Sessions",
    description: "List the caller's own active sessions.",
    http_method: "GET",
    route_pattern: "/api/v1/auth/sessions/",
    operation_type: "list",
    risk_level: "low",
    version: "1.0.0",
    category_key: "session_management",
    category_label: "Session Management",
    is_dependency_root: false,
    requires_superadmin: false,
    forward: [
      [
        "authenticate.session.login",
        "A session must be established by login before this endpoint is usable.",
      ],
    ],
    is_sensitive: false,
    ...NEVER,
  },
  {
    permission_key: "authenticate.mfa.enroll",
    app_key: "authenticate",
    model_key: "mfa",
    endpoint_key: "mfa-enroll",
    display_name: "Begin MFA Enrollment",
    description:
      "Create a pending TOTP device and return its secret + otpauth URL.",
    http_method: "POST",
    route_pattern: "/api/v1/auth/mfa/enroll/",
    operation_type: "custom",
    risk_level: "medium",
    version: "1.0.0",
    category_key: "authentication",
    category_label: "Authentication",
    is_dependency_root: false,
    requires_superadmin: false,
    forward: [
      [
        "authenticate.session.login",
        "A session must be established by login before this endpoint is usable.",
      ],
    ],
    is_sensitive: true,
    ...NEVER,
  },
  {
    permission_key: "authenticate.mfa.verify",
    app_key: "authenticate",
    model_key: "mfa",
    endpoint_key: "mfa-verify",
    display_name: "Confirm MFA Enrollment",
    description:
      "Confirm a pending TOTP enrollment with a current code, activating MFA.",
    http_method: "POST",
    route_pattern: "/api/v1/auth/mfa/verify/",
    operation_type: "custom",
    risk_level: "medium",
    version: "1.0.0",
    category_key: "authentication",
    category_label: "Authentication",
    is_dependency_root: false,
    requires_superadmin: false,
    forward: [
      [
        "authenticate.mfa.enroll",
        "Enrollment must be started before it can be confirmed.",
      ],
    ],
    is_sensitive: true,
    ...NEVER,
  },
  {
    permission_key: "authenticate.mfa.disable",
    app_key: "authenticate",
    model_key: "mfa",
    endpoint_key: "mfa-disable",
    display_name: "Disable MFA",
    description:
      "Disable the caller's own MFA after confirming password + a current code.",
    http_method: "POST",
    route_pattern: "/api/v1/auth/mfa/disable/",
    operation_type: "custom",
    risk_level: "high",
    version: "1.0.0",
    category_key: "authentication",
    category_label: "Authentication",
    is_dependency_root: false,
    requires_superadmin: false,
    forward: [
      [
        "authenticate.mfa.verify",
        "MFA must be enabled (enrolled and confirmed) before it can be disabled.",
      ],
    ],
    is_sensitive: true,
    is_active: false, // Divergence 2 — see the module docblock above.
    is_deprecated: false,
    deprecated_at: null,
    sunset_at: null,
    replaced_by_permission_key: "",
    removal_ticket: "",
    removal_reason: "",
  },

  // ─── inventory ───────────────────────────────────────────────────────────
  {
    permission_key: "inventory.department.list",
    app_key: "inventory",
    model_key: "department",
    endpoint_key: "department-list",
    display_name: "List Departments",
    description: "List all departments, active and inactive (staff).",
    http_method: "GET",
    route_pattern: "/api/v1/inventory/departments/",
    operation_type: "list",
    risk_level: "low",
    version: "1.0.0",
    category_key: "catalogue_management",
    category_label: "Catalogue Management",
    is_dependency_root: true,
    requires_superadmin: false,
    forward: [],
    is_sensitive: false,
    ...NEVER,
  },
  {
    permission_key: "inventory.department.create",
    app_key: "inventory",
    model_key: "department",
    endpoint_key: "department-create",
    display_name: "Create Department",
    description: "Create a department (staff).",
    http_method: "POST",
    route_pattern: "/api/v1/inventory/departments/",
    operation_type: "create",
    risk_level: "medium",
    version: "1.0.0",
    category_key: "catalogue_management",
    category_label: "Catalogue Management",
    is_dependency_root: false,
    requires_superadmin: false,
    forward: [
      [
        "inventory.department.list",
        "Meaningful only for a caller who can already use inventory.department.list.",
      ],
    ],
    is_sensitive: false,
    ...NEVER,
  },
  {
    // Pattern-completed, not independently read — see the module docblock.
    permission_key: "inventory.department.update",
    app_key: "inventory",
    model_key: "department",
    endpoint_key: "department-update",
    display_name: "Update Department",
    description: "Update a department (staff).",
    http_method: "PATCH",
    route_pattern: "/api/v1/inventory/departments/<pk>/",
    operation_type: "update",
    risk_level: "medium",
    version: "1.0.0",
    category_key: "catalogue_management",
    category_label: "Catalogue Management",
    is_dependency_root: false,
    requires_superadmin: false,
    forward: [
      [
        "inventory.department.list",
        "Meaningful only for a caller who can already use inventory.department.list.",
      ],
    ],
    is_sensitive: false,
    ...NEVER,
  },
  {
    permission_key: "inventory.department.delete",
    app_key: "inventory",
    model_key: "department",
    endpoint_key: "department-delete",
    display_name: "Delete Department",
    description:
      "Delete a department (SUPERADMIN ONLY). Refused with 409 while referenced (PROTECT).",
    http_method: "DELETE",
    route_pattern: "/api/v1/inventory/departments/<pk>/",
    operation_type: "delete",
    // Divergence 1 — real value is "high". See the module docblock above.
    risk_level: "critical",
    version: "1.1.0",
    category_key: "catalogue_management",
    category_label: "Catalogue Management",
    is_dependency_root: false,
    requires_superadmin: true,
    forward: [
      [
        "inventory.department.list",
        "Meaningful only for a caller who can already use inventory.department.list.",
      ],
    ],
    is_sensitive: true,
    ...NEVER,
  },
  {
    // Pattern-completed, not independently read — see the module docblock.
    permission_key: "inventory.category.list",
    app_key: "inventory",
    model_key: "category",
    endpoint_key: "category-list",
    display_name: "List Categories",
    description: "List all categories, active and inactive (staff).",
    http_method: "GET",
    route_pattern: "/api/v1/inventory/categories/",
    operation_type: "list",
    risk_level: "low",
    version: "1.0.0",
    category_key: "catalogue_management",
    category_label: "Catalogue Management",
    is_dependency_root: true,
    requires_superadmin: false,
    forward: [],
    is_sensitive: false,
    ...NEVER,
  },
  {
    permission_key: "inventory.category.delete",
    app_key: "inventory",
    model_key: "category",
    endpoint_key: "category-delete",
    display_name: "Delete Category",
    description:
      "Delete a category (SUPERADMIN ONLY). Refused with 409 while referenced (PROTECT).",
    http_method: "DELETE",
    route_pattern: "/api/v1/inventory/categories/<pk>/",
    operation_type: "delete",
    risk_level: "high",
    version: "1.0.0",
    category_key: "catalogue_management",
    category_label: "Catalogue Management",
    is_dependency_root: false,
    requires_superadmin: true,
    forward: [
      [
        "inventory.category.list",
        "Meaningful only for a caller who can already use inventory.category.list.",
      ],
    ],
    is_sensitive: true,
    ...NEVER,
  },
  {
    // Pattern-completed, not independently read — see the module docblock.
    permission_key: "inventory.attribute.list",
    app_key: "inventory",
    model_key: "attribute",
    endpoint_key: "attribute-list",
    display_name: "List Attributes",
    description: "List all attributes for a product type (staff).",
    http_method: "GET",
    route_pattern: "/api/v1/inventory/attributes/",
    operation_type: "list",
    risk_level: "low",
    version: "1.0.0",
    category_key: "catalogue_management",
    category_label: "Catalogue Management",
    is_dependency_root: true,
    requires_superadmin: false,
    forward: [],
    is_sensitive: false,
    ...NEVER,
  },
  {
    permission_key: "inventory.attribute.delete",
    app_key: "inventory",
    model_key: "attribute",
    endpoint_key: "attribute-delete",
    display_name: "Delete Attribute",
    description:
      "Delete a attribute (SUPERADMIN ONLY). Refused with 409 while referenced (PROTECT).",
    http_method: "DELETE",
    route_pattern: "/api/v1/inventory/attributes/<pk>/",
    operation_type: "delete",
    risk_level: "high",
    version: "1.0.0",
    category_key: "catalogue_management",
    category_label: "Catalogue Management",
    is_dependency_root: false,
    requires_superadmin: true,
    forward: [
      [
        "inventory.attribute.list",
        "Meaningful only for a caller who can already use inventory.attribute.list.",
      ],
    ],
    is_sensitive: true,
    ...NEVER,
  },
  {
    // Pattern-completed, not independently read — see the module docblock.
    permission_key: "inventory.brand.list",
    app_key: "inventory",
    model_key: "brand",
    endpoint_key: "brand-list",
    display_name: "List Brands",
    description: "List all brands, active and inactive (staff).",
    http_method: "GET",
    route_pattern: "/api/v1/inventory/brands/",
    operation_type: "list",
    risk_level: "low",
    version: "1.0.0",
    category_key: "catalogue_management",
    category_label: "Catalogue Management",
    is_dependency_root: true,
    requires_superadmin: false,
    forward: [],
    is_sensitive: false,
    ...NEVER,
  },
  {
    permission_key: "inventory.brand.delete",
    app_key: "inventory",
    model_key: "brand",
    endpoint_key: "brand-delete",
    display_name: "Delete Brand",
    description:
      "Delete a brand (SUPERADMIN ONLY). Refused with 409 while referenced (PROTECT).",
    http_method: "DELETE",
    route_pattern: "/api/v1/inventory/brands/<pk>/",
    operation_type: "delete",
    risk_level: "high",
    version: "1.0.0",
    category_key: "catalogue_management",
    category_label: "Catalogue Management",
    is_dependency_root: false,
    requires_superadmin: true,
    forward: [
      [
        "inventory.brand.list",
        "Meaningful only for a caller who can already use inventory.brand.list.",
      ],
    ],
    is_sensitive: true,
    ...NEVER,
  },

  // ─── policy_engine (this API describing itself) ───────────────────────────
  {
    permission_key: "policy_engine.application.list",
    app_key: "policy_engine",
    model_key: "application",
    endpoint_key: "application-list",
    display_name: "List Policy Applications",
    description:
      "List all registered policy applications in the Core Policy Engine.",
    http_method: "GET",
    route_pattern: "/api/v1/policy/apps/",
    operation_type: "list",
    risk_level: "low",
    version: "1.0.0",
    category_key: "policy_engine_administration",
    category_label: "Policy Engine Administration",
    is_dependency_root: false,
    requires_superadmin: false,
    forward: [],
    is_sensitive: false,
    ...NEVER,
  },
  {
    permission_key: "policy_engine.application.read",
    app_key: "policy_engine",
    model_key: "application",
    endpoint_key: "application-read",
    display_name: "View Policy Application Detail",
    description:
      "Retrieve a single policy application with its models and endpoints.",
    http_method: "GET",
    route_pattern: "/api/v1/policy/apps/<app_key>/",
    operation_type: "read",
    risk_level: "low",
    version: "1.0.0",
    category_key: "policy_engine_administration",
    category_label: "Policy Engine Administration",
    is_dependency_root: false,
    requires_superadmin: false,
    forward: [
      [
        "policy_engine.application.list",
        "Reading a specific application is only meaningful when list access is granted.",
      ],
    ],
    is_sensitive: false,
    ...NEVER,
  },
  {
    permission_key: "policy_engine.permission.tree",
    app_key: "policy_engine",
    model_key: "application",
    endpoint_key: "permission-tree",
    display_name: "View UI Permission Tree",
    description:
      "Return the full categorised permission tree for frontend permission assignment UIs.",
    http_method: "GET",
    route_pattern: "/api/v1/policy/permissions/tree/",
    operation_type: "list",
    risk_level: "low",
    version: "1.0.0",
    category_key: "policy_engine_administration",
    category_label: "Policy Engine Administration",
    is_dependency_root: false,
    requires_superadmin: false,
    forward: [
      [
        "policy_engine.application.list",
        "The tree groups by application; application list access is a prerequisite.",
      ],
    ],
    is_sensitive: false,
    ...NEVER,
  },
  {
    permission_key: "policy_engine.endpoint.read",
    app_key: "policy_engine",
    model_key: "endpoint",
    endpoint_key: "endpoint-read",
    display_name: "View Endpoint Detail",
    description:
      "Retrieve metadata for a single endpoint by its permission key.",
    http_method: "GET",
    route_pattern: "/api/v1/policy/endpoints/<permission_key>/",
    operation_type: "read",
    risk_level: "low",
    version: "1.0.0",
    category_key: "policy_engine_administration",
    category_label: "Policy Engine Administration",
    is_dependency_root: false,
    requires_superadmin: false,
    forward: [
      [
        "policy_engine.application.read",
        "Every endpoint belongs to an application; application read access is a prerequisite.",
      ],
    ],
    is_sensitive: false,
    ...NEVER,
  },
  {
    permission_key: "policy_engine.endpoint.read_dependencies",
    app_key: "policy_engine",
    model_key: "endpoint",
    endpoint_key: "endpoint-read-dependencies",
    display_name: "View Endpoint Dependencies",
    description:
      "Retrieve the forward and backward dependency graph for a specific endpoint.",
    http_method: "GET",
    route_pattern: "/api/v1/policy/endpoints/<permission_key>/dependencies/",
    operation_type: "custom",
    risk_level: "low",
    version: "1.0.0",
    category_key: "policy_engine_administration",
    category_label: "Policy Engine Administration",
    is_dependency_root: false,
    requires_superadmin: false,
    forward: [
      [
        "policy_engine.endpoint.read",
        "Dependency data is scoped to an endpoint; endpoint read access is required first.",
      ],
    ],
    is_sensitive: false,
    ...NEVER,
  },
  {
    permission_key: "policy_engine.endpoint.read_versions",
    app_key: "policy_engine",
    model_key: "endpoint",
    endpoint_key: "endpoint-read-versions",
    display_name: "View Endpoint Version History",
    description:
      "Retrieve the immutable version history for a specific endpoint.",
    http_method: "GET",
    route_pattern: "/api/v1/policy/endpoints/<permission_key>/versions/",
    operation_type: "custom",
    risk_level: "low",
    version: "1.0.0",
    category_key: "policy_engine_administration",
    category_label: "Policy Engine Administration",
    is_dependency_root: false,
    requires_superadmin: false,
    forward: [
      [
        "policy_engine.endpoint.read",
        "Version history is scoped to an endpoint; endpoint read access is required first.",
      ],
    ],
    is_sensitive: false,
    ...NEVER,
  },
  {
    permission_key: "policy_engine.endpoint.read_changelog",
    app_key: "policy_engine",
    model_key: "endpoint",
    endpoint_key: "endpoint-read-changelog",
    display_name: "View Endpoint Changelog",
    description:
      "Retrieve the immutable audit changelog for a specific endpoint.",
    http_method: "GET",
    route_pattern: "/api/v1/policy/endpoints/<permission_key>/changelog/",
    operation_type: "custom",
    risk_level: "low",
    version: "1.0.0",
    category_key: "policy_engine_administration",
    category_label: "Policy Engine Administration",
    is_dependency_root: false,
    requires_superadmin: false,
    forward: [
      [
        "policy_engine.endpoint.read",
        "Changelog data is scoped to an endpoint; endpoint read access is required first.",
      ],
    ],
    is_sensitive: false,
    ...NEVER,
  },
];

const APP_DISPLAY_NAMES: Record<string, string> = {
  audit: "Audit",
  authenticate: "Authenticate",
  inventory: "Inventory",
  policy_engine: "Core Policy Engine",
};

const APP_DESCRIPTIONS: Record<string, string> = {
  audit: "The central audit log — what happened, who did it, and when.",
  authenticate: "Sign-in, sessions, MFA and device limits.",
  inventory:
    "The catalogue's structure: departments, categories, brands, attributes.",
  policy_engine: "This registry, describing itself.",
};

const SEED_APPLICATIONS: PolicyApplication[] = Object.keys(
  APP_DISPLAY_NAMES,
).map((key, index) => ({
  id: `app-${key}`,
  key,
  display_name: APP_DISPLAY_NAMES[key] ?? key,
  description: APP_DESCRIPTIONS[key] ?? "",
  current_version: key === "audit" ? "1.1.0" : "1.0.0",
  is_active: true,
  is_deprecated: false,
  created_at: "2026-01-05T00:00:00Z",
  updated_at: index === 0 ? "2026-08-01T00:00:00Z" : "2026-07-21T00:00:00Z",
}));

// ─── Derived shapes ─────────────────────────────────────────────────────────

function toEndpoint(seed: SeedEndpoint): PolicyEndpoint {
  return {
    id: `endpoint-${seed.endpoint_key}`,
    application_key: seed.app_key,
    model_key: seed.model_key,
    key: seed.endpoint_key,
    permission_key: seed.permission_key,
    http_method: seed.http_method,
    route_pattern: seed.route_pattern,
    operation_type: seed.operation_type,
    display_name: seed.display_name,
    risk_level: seed.risk_level,
    current_version: seed.version,
    is_internal: false,
    is_dependency_root: seed.is_dependency_root,
    is_active: seed.is_active,
    is_deprecated: seed.is_deprecated,
    deprecated_at: seed.deprecated_at,
    disabled_at: null,
    sunset_at: seed.sunset_at,
    replaced_by_permission_key: seed.replaced_by_permission_key,
    removal_ticket: seed.removal_ticket,
    removal_reason: seed.removal_reason,
  };
}

function toTreeNode(seed: SeedEndpoint): PermissionTreeNode {
  return {
    key: seed.permission_key,
    label: seed.display_name,
    operation: seed.operation_type,
    description: seed.description,
    risk_level: seed.risk_level,
    is_sensitive: seed.is_sensitive,
    is_active: seed.is_active,
    is_deprecated: seed.is_deprecated,
    deprecated_at: seed.deprecated_at,
    disabled_at: null,
    sunset_at: seed.sunset_at,
    replaced_by_permission_key: seed.replaced_by_permission_key,
    removal_ticket: seed.removal_ticket,
    removal_reason: seed.removal_reason,
    dependencies: seed.forward.map(([target]) => target),
  };
}

function findSeed(permissionKey: string): SeedEndpoint | undefined {
  return SEED_ENDPOINTS.find((seed) => seed.permission_key === permissionKey);
}

// ─── Applications ────────────────────────────────────────────────────────────

export async function listApplications(
  page: number,
  pageSize: number,
): Promise<{ rows: PolicyApplication[]; total: number }> {
  if (page > 1) {
    // The real backend's paginator 404s past the last page; the API layer
    // translates that into an empty page (`isPageOutOfRange`), which this
    // fixture reproduces directly rather than throwing and catching.
    return { rows: [], total: SEED_APPLICATIONS.length };
  }
  return {
    rows: SEED_APPLICATIONS.slice(0, pageSize),
    total: SEED_APPLICATIONS.length,
  };
}

export async function getApplication(
  appKey: string,
): Promise<PolicyApplicationDetail> {
  const app = SEED_APPLICATIONS.find((row) => row.key === appKey);
  if (!app) throw POLICY_ERROR("NOT_FOUND", 404);

  const endpoints = SEED_ENDPOINTS.filter((seed) => seed.app_key === appKey);
  const modelKeys = Array.from(
    new Set(endpoints.map((seed) => seed.model_key)),
  );
  const policy_models: PolicyModel[] = modelKeys.map((key) => ({
    key,
    display_name: key
      .split("_")
      .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
      .join(" "),
  }));

  return {
    ...app,
    policy_models,
    endpoints: endpoints.map(toEndpoint),
  };
}

// ─── The permission tree ──────────────────────────────────────────────────────

export async function getPermissionTree(
  appKey: string | null,
  includeInactive: boolean,
): Promise<PermissionTreeApp[]> {
  const eligible = SEED_ENDPOINTS.filter((seed) => {
    if (seed.omitFromTree) return false;
    if (appKey && seed.app_key !== appKey) return false;
    if (!includeInactive && !seed.is_active) return false;
    return true;
  });

  const apps = Array.from(new Set(eligible.map((seed) => seed.app_key)));
  return apps.map((app) => {
    const appEndpoints = eligible.filter((seed) => seed.app_key === app);
    const categoryKeys = Array.from(
      new Set(appEndpoints.map((seed) => seed.category_key)),
    );
    return {
      app,
      groups: categoryKeys.map((categoryKey) => {
        const inCategory = appEndpoints.filter(
          (seed) => seed.category_key === categoryKey,
        );
        return {
          key: categoryKey,
          label: inCategory[0]?.category_label ?? categoryKey,
          permissions: inCategory.map(toTreeNode),
        };
      }),
    };
  });
}

// ─── One endpoint ─────────────────────────────────────────────────────────────

export async function getEndpoint(
  permissionKey: string,
): Promise<PolicyEndpoint> {
  const seed = findSeed(permissionKey);
  if (!seed) throw POLICY_ERROR("NOT_FOUND", 404);
  return toEndpoint(seed);
}

export async function getEndpointDependencies(
  permissionKey: string,
): Promise<PolicyDependencies> {
  const seed = findSeed(permissionKey);
  if (!seed) throw POLICY_ERROR("NOT_FOUND", 404);

  const forward: PolicyDependencyEdge[] = seed.forward.map(
    ([target, reason]): PolicyDependencyEdge => ({
      target_endpoint__permission_key: target,
      dependency_type: "requires",
      enforcement_mode: "strict",
      reason,
    }),
  );

  // Backward is never authored directly — it is every other endpoint's
  // forward edge that names this one, exactly as the digest describes it:
  // "what would break if this endpoint were removed."
  const backward: PolicyDependencyEdge[] = SEED_ENDPOINTS.filter((other) =>
    other.forward.some(([target]) => target === permissionKey),
  ).map((other): PolicyDependencyEdge => {
    const edge = other.forward.find(([target]) => target === permissionKey);
    return {
      target_endpoint__permission_key: other.permission_key,
      dependency_type: "requires",
      enforcement_mode: "strict",
      reason: edge?.[1] ?? "",
    };
  });

  return { forward, backward };
}

export async function getEndpointVersions(
  permissionKey: string,
): Promise<PolicyEndpointVersion[]> {
  const seed = findSeed(permissionKey);
  if (!seed) throw POLICY_ERROR("NOT_FOUND", 404);

  // Every endpoint gets its current version. The two flagged in
  // `VERSION_HISTORY_OVERRIDES` also get an earlier one, most-recent-first —
  // enough to exercise a real history without hand-writing 25 of them.
  const earlier = VERSION_HISTORY_OVERRIDES[permissionKey];
  const versions: PolicyEndpointVersion[] = [
    {
      id: `version-${seed.endpoint_key}-current`,
      permission_key: permissionKey,
      version: seed.version,
      route_pattern: seed.route_pattern,
      http_method: seed.http_method,
      operation_type: seed.operation_type,
      snapshot: {
        route_pattern: seed.route_pattern,
        http_method: seed.http_method,
      },
      is_current: true,
      is_deprecated: seed.is_deprecated,
      created_at: "2026-06-01T00:00:00Z",
    },
  ];
  if (earlier) versions.push(earlier);
  return versions;
}

const VERSION_HISTORY_OVERRIDES: Record<string, PolicyEndpointVersion> = {
  "inventory.department.delete": {
    id: "version-department-delete-1.0.0",
    permission_key: "inventory.department.delete",
    version: "1.0.0",
    route_pattern: "/api/v1/inventory/departments/<pk>/",
    http_method: "DELETE",
    operation_type: "delete",
    snapshot: {
      route_pattern: "/api/v1/inventory/departments/<pk>/",
      http_method: "DELETE",
      note: "Originally a hard delete with no PROTECT guard.",
    },
    is_current: false,
    is_deprecated: false,
    created_at: "2026-02-10T00:00:00Z",
  },
  "audit.event.facets": {
    id: "version-event-facets-0.9.0",
    permission_key: "audit.event.facets",
    version: "0.9.0",
    route_pattern: "/api/v1/audit/events/facets/",
    http_method: "GET",
    operation_type: "custom",
    snapshot: {
      route_pattern: "/api/v1/audit/events/facets/",
      http_method: "GET",
    },
    is_current: false,
    is_deprecated: false,
    created_at: "2026-01-15T00:00:00Z",
  },
};

const CHANGELOG_OVERRIDES: Record<string, PolicyChangeLog[]> = {
  "inventory.department.delete": [
    {
      id: "cl-department-delete-3",
      application_key: "inventory",
      permission_key: "inventory.department.delete",
      change_type: "security_fix",
      summary:
        "Added the PROTECT guard — the endpoint used to hard-delete without checking for referencing categories.",
      reason: "A department delete was silently orphaning categories.",
      created_by_type: "human",
      created_by_identifier: "dev.sita",
      branch_name: "fix/department-delete-protect",
      based_on_commit_sha: "a1b2c3d",
      migration_reference: "0014_department_protect",
      created_at: "2026-06-01T00:00:00Z",
    },
    {
      id: "cl-department-delete-2",
      application_key: "inventory",
      permission_key: "inventory.department.delete",
      change_type: "breaking_change",
      summary:
        "Restricted to superadmin only. Previously any staff account could call it.",
      reason:
        "Structural catalogue deletes are the eight superadmin-only acts (core §10).",
      created_by_type: "human",
      created_by_identifier: "dev.rajesh",
      branch_name: "fix/superadmin-deletes",
      based_on_commit_sha: "f9e8d7c",
      migration_reference: "",
      created_at: "2026-04-12T00:00:00Z",
    },
    {
      id: "cl-department-delete-1",
      application_key: "inventory",
      permission_key: "inventory.department.delete",
      change_type: "created",
      summary: "Endpoint registered.",
      reason: "",
      created_by_type: "system",
      created_by_identifier: "sync_policy_registry",
      branch_name: "",
      based_on_commit_sha: "0000000",
      migration_reference: "",
      created_at: "2026-02-10T00:00:00Z",
    },
  ],
  "audit.event.facets": [
    {
      id: "cl-event-facets-2",
      application_key: "audit",
      permission_key: "audit.event.facets",
      change_type: "deprecated",
      summary: "Deprecated in favour of meta on the list endpoint.",
      reason: "Two calls to render one filter bar was worth folding into one.",
      created_by_type: "ai",
      created_by_identifier: "codegen-governance-bot",
      branch_name: "chore/fold-facets-into-list",
      based_on_commit_sha: "77aa11c",
      migration_reference: "",
      created_at: "2026-08-01T00:00:00Z",
    },
    {
      id: "cl-event-facets-1",
      application_key: "audit",
      permission_key: "audit.event.facets",
      change_type: "created",
      summary: "Endpoint registered.",
      reason: "",
      created_by_type: "system",
      created_by_identifier: "sync_policy_registry",
      branch_name: "",
      based_on_commit_sha: "0000000",
      migration_reference: "",
      created_at: "2026-01-15T00:00:00Z",
    },
  ],
};

/** Every other endpoint gets one "created" row — a real registry never has zero. */
function defaultChangelog(
  permissionKey: string,
  appKey: string,
): PolicyChangeLog[] {
  return [
    {
      id: `cl-${permissionKey}-1`,
      application_key: appKey,
      permission_key: permissionKey,
      change_type: "created" as ChangeType,
      summary: "Endpoint registered.",
      reason: "",
      created_by_type: "system" as CreatedByType,
      created_by_identifier: "sync_policy_registry",
      branch_name: "",
      based_on_commit_sha: "0000000",
      migration_reference: "",
      created_at: "2026-01-05T00:00:00Z",
    },
  ];
}

export async function getEndpointChangelog(
  permissionKey: string,
  page: number,
  pageSize: number,
): Promise<{ rows: PolicyChangeLog[]; total: number }> {
  const seed = findSeed(permissionKey);
  if (!seed) throw POLICY_ERROR("NOT_FOUND", 404);

  const all =
    CHANGELOG_OVERRIDES[permissionKey] ??
    defaultChangelog(permissionKey, seed.app_key);

  if ((page - 1) * pageSize >= all.length && page > 1) {
    return { rows: [], total: all.length };
  }
  const start = (page - 1) * pageSize;
  return { rows: all.slice(start, start + pageSize), total: all.length };
}
