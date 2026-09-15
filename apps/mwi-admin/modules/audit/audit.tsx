"use client";

import { useMemo, useState } from "react";

import { useSearchParams } from "next/navigation";

import {
  DataTableShell,
  ModuleErrorBoundary,
  type FilterState,
} from "@peppermint/admin";
import {
  Group,
  Stack,
  Text,
  VisuallyHidden,
  notifications,
} from "@peppermint/ui";
import "@peppermint/ui/styles/datatable.css";
import { WarningIcon } from "@peppermint/ui/icons";

import * as api from "./audit.api";
import { AUDIT_COLUMNS } from "./audit.columns";
import {
  AUDIT_HEADING,
  AUDIT_LEAD,
  AUDIT_NOT_PROOF_NOTE,
  PERMISSION_DENIED_NOTE,
  SEARCH_MIN_LENGTH,
  SEARCH_PLACEHOLDER,
  SEARCH_SCOPE_LABEL,
  auditErrorCode,
  auditRefusalFor,
} from "./audit.constants";
import { auditEventKeys } from "./audit.keys";
import { buildAuditQueryFilters, initialAuditFilterState } from "./audit.utils";
import { AuditFiltersBar } from "./components/audit-filters-bar";
import type { AuditEvent, AuditEventQueryFilters } from "./audit.types";

/**
 * `/audit` — the central, cross-app activity log. Read-only: no create, no
 * edit, no delete, and no bulk action — every "action" on this screen is a
 * filter or a deep link (`audit` §"Permissions").
 *
 * ## The sentence this page exists to carry
 *
 * `audit` §9, verbatim: emission is wrapped so a failure is logged, not
 * raised, so *"a successful action may occasionally have no central audit
 * event, even though it happened."* `AUDIT_NOT_PROOF_NOTE` renders above the
 * table, not in a tooltip — an operator who reads a gap here as proof that a
 * colleague did nothing is the one failure mode no table design prevents.
 *
 * ## Ten filters, and where their state lives
 *
 * `DataTableShell` fetches its own data via `queryGetFn` + `queryKey` and
 * accepts no children, so a control that needs the shell's own page state
 * (to reset it on change) has to render **inside** the shell, through
 * `headerRight` — the same trick `customers.tsx`'s `StatusFilter` uses for
 * one filter. `AuditFiltersBar` is that control, carrying ten. The filter
 * *values* are owned here, one level up, because `forceFilters` is a prop on
 * `<DataTableShell>` itself and has to be computed before the shell renders
 * its children.
 *
 * `search` is the shell's own search box (`?search=` in `audit` §Filters,
 * `summary` only, **≥ 2 characters**) — gated here so a one-character typo
 * never reaches the API as a guaranteed `VALIDATION_ERROR`.
 *
 * ## The record-timeline deep link
 *
 * `?entity_type=&entity_id=&order=asc` on this same route is the YELLOW
 * composition `audit` §"A record's timeline" describes: there is no
 * per-record history endpoint, but this filter combination is one.
 * `initialAuditFilterState` reads it once, at mount — after that the
 * operator owns the controls, same as `orders.tsx`'s `?q=`.
 *
 * ## `PERMISSION_DENIED` hides the whole surface
 *
 * `audit` §8's own instruction: *"hide the audit UI"*. In practice this is
 * defensive — permission keys here are descriptive, not enforced, and the
 * real gate is `is_staff` (`audit` Gaps 9) — but the digest is explicit
 * enough to build for, so `onError` catches the code and swaps the whole
 * shell for a plain refusal rather than the shell's own generic error state.
 */
export function ModuleAudit() {
  const searchParams = useSearchParams();
  const [filters, setFilters] = useState(() =>
    initialAuditFilterState(searchParams),
  );
  const [permissionDenied, setPermissionDenied] = useState(false);

  const forceFilters = useMemo<FilterState>(
    () => buildAuditQueryFilters(filters) as FilterState,
    [filters],
  );

  if (permissionDenied) {
    return (
      <ModuleErrorBoundary moduleName="Audit log">
        <Stack gap="xs" p="lg">
          <VisuallyHidden component="h1">Audit log</VisuallyHidden>
          <Text fw={600} fz="h4">
            Not available
          </Text>
          <Text c="dimmed" size="sm">
            {PERMISSION_DENIED_NOTE}
          </Text>
        </Stack>
      </ModuleErrorBoundary>
    );
  }

  return (
    <ModuleErrorBoundary moduleName="Audit log">
      <Stack gap="md" p="lg">
        <VisuallyHidden component="h1">Audit log</VisuallyHidden>

        <Group gap={6} wrap="nowrap" align="flex-start">
          <WarningIcon
            aria-label="Important"
            size={14}
            style={{ flexShrink: 0, marginTop: 2 }}
          />
          <Text c="dimmed" fz="xs">
            {AUDIT_NOT_PROOF_NOTE}
          </Text>
        </Group>

        <DataTableShell<AuditEvent>
          columns={AUDIT_COLUMNS}
          dataKey="rows"
          defaultPageSize={20}
          disableActions
          disableCreateButton
          enableServerQuery
          forceFilters={forceFilters}
          headerRight={
            <AuditFiltersBar onChange={setFilters} value={filters} />
          }
          idAccessor="id"
          moduleInfo={{
            name: "audit-events",
            label: AUDIT_HEADING,
            description: AUDIT_LEAD,
          }}
          onError={(error) => {
            if (auditErrorCode(error) === "PERMISSION_DENIED") {
              setPermissionDenied(true);
              return;
            }
            // The shell's own inline failure state names nothing specific.
            // A `VALIDATION_ERROR` that slipped past this bar's own
            // client-side checks (`auditFilterValidation`) is exactly the
            // case this names — a toast, not a second inline message, since
            // the shell already renders one.
            notifications.show({
              color: "red",
              title: "Couldn't load the audit log",
              message: auditRefusalFor(error),
            });
          }}
          paginationKey="meta"
          queryGetFn={async (params) => {
            const filterParams = (params?.filters ??
              {}) as AuditEventQueryFilters;
            const search = params?.search?.trim();
            const { rows, total } = await api.listAuditEvents({
              page: params?.page,
              pageSize: params?.pageSize,
              filters: {
                ...filterParams,
                search:
                  search && search.length >= SEARCH_MIN_LENGTH
                    ? search
                    : undefined,
              },
            });
            return { rows, meta: { total } };
          }}
          queryKey={auditEventKeys.lists()}
          searchPlaceholder={SEARCH_PLACEHOLDER}
          searchScopeLabel={SEARCH_SCOPE_LABEL}
        />
      </Stack>
    </ModuleErrorBoundary>
  );
}

export default ModuleAudit;
