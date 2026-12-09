"use client";

import { useTableStore } from "@peppermint/admin";
import {
  Button,
  DateInput,
  Group,
  Select,
  Stack,
  Text,
  TextInput,
} from "@peppermint/ui";
import { XIcon } from "@peppermint/ui/icons";

import {
  ACTOR_TYPE_LABELS,
  DATE_FILTER_NOTE,
  DEFAULT_AUDIT_FILTER_STATE,
  FISCAL_YEAR_PLACEHOLDER,
  ORDER_OPTIONS,
  OUTCOME_FILTER_OPTIONS,
  recordTimelinePinnedNote,
} from "../../audit.constants";
import { useAuditFacets } from "../../audit.hooks";
import {
  auditFilterValidation,
  formatDateParam,
  hasActiveAuditFilters,
  offerableActorTypes,
  parseDateParam,
} from "../../audit.utils";
import type { AuditActorType, AuditFilterState } from "../../audit.types";
import type { AuditFiltersBarProps } from "./audit-filters-bar.types";

/**
 * Every filter control on `/audit`, in one place — `audit` §"List Page":
 * ten filters, all AND-combined, most populated from `GET /audit/events/facets/`.
 *
 * Rendered through `DataTableShell`'s `headerRight`, which is the only
 * extension point that runs inside the shell's own `DataTableWrapper`
 * context (`DataTableShell.md`, "Context") — that is what lets this
 * component call `useTableStore` to reset the table to page 1 on every
 * change. `forceFilters` itself is a prop on `<DataTableShell>`, so the
 * *values* have to be owned one level up, in `audit.tsx` — the same split
 * `catalogue/stock`'s ledger filters use for its one filter; this is that
 * pattern carrying ten.
 *
 * ## The pinned mode
 *
 * `value.entityId` is set only by a record-timeline deep link
 * (`auditRecordTimelineHref`) — there is no control for it here, because a
 * UUID is not something an operator picks from a list. While it is set, the
 * Entity type control is locked to match it (changing one without the other
 * would silently ask for a UUID under a different type) and a banner
 * explains the pin with a way back to the unfiltered log.
 */
export function AuditFiltersBar({ value, onChange }: AuditFiltersBarProps) {
  const useTable = useTableStore();
  const setPage = useTable((state) => state.setPage);
  const facets = useAuditFacets();

  function update(patch: Partial<AuditFilterState>) {
    onChange({ ...value, ...patch });
    // `forceFilters` is never cleared by the store, and changing it does not
    // reset the table's own page — a filter that narrows the result out from
    // under page 7 would otherwise read as an empty, broken log.
    setPage(1);
  }

  function clearRecordFilter() {
    update({ entityType: "", entityId: "" });
  }

  function clearAll() {
    onChange(DEFAULT_AUDIT_FILTER_STATE);
    setPage(1);
  }

  const validation = auditFilterValidation(value);
  const facetsUnavailable = facets.isError;
  const appOptions = facets.data?.apps ?? [];
  const actionOptions = facets.data?.actions ?? [];
  const entityTypeOptions = facets.data?.entity_types ?? [];
  const actorTypeOptions = offerableActorTypes(facets.data?.actor_types);

  return (
    <Stack gap={6}>
      {value.entityId ? (
        <Group gap="xs" wrap="wrap">
          <Text fz="xs">{recordTimelinePinnedNote(value.entityType)}</Text>
          <Button
            leftSection={<XIcon size={12} />}
            onClick={clearRecordFilter}
            size="xs"
            variant="subtle"
          >
            Show the full log
          </Button>
        </Group>
      ) : null}

      <Group align="flex-end" gap="xs" wrap="wrap">
        <Select
          aria-label="Filter by app"
          clearable
          data={appOptions}
          disabled={facetsUnavailable}
          label="App"
          onChange={(next) => update({ app: next ?? "" })}
          placeholder="Any"
          searchable
          size="xs"
          value={value.app || null}
          w={130}
        />
        <Select
          aria-label="Filter by action"
          clearable
          data={actionOptions}
          disabled={facetsUnavailable}
          label="Action"
          onChange={(next) => update({ action: next ?? "" })}
          placeholder="Any"
          searchable
          size="xs"
          value={value.action || null}
          w={150}
        />
        <Select
          aria-label="Filter by entity type"
          clearable
          data={entityTypeOptions}
          disabled={facetsUnavailable || Boolean(value.entityId)}
          label="Entity type"
          onChange={(next) => update({ entityType: next ?? "" })}
          placeholder="Any"
          searchable
          size="xs"
          value={value.entityType || null}
          w={150}
        />
        <Select
          aria-label="Filter by actor type"
          clearable
          data={actorTypeOptions.map((type) => ({
            value: type,
            label: ACTOR_TYPE_LABELS[type],
          }))}
          disabled={facetsUnavailable}
          label="Actor type"
          onChange={(next) =>
            update({ actorType: (next as AuditActorType | null) ?? "" })
          }
          placeholder="Any"
          size="xs"
          value={value.actorType || null}
          w={130}
        />
        <Select
          aria-label="Filter by outcome"
          clearable
          data={OUTCOME_FILTER_OPTIONS}
          label="Outcome"
          onChange={(next) =>
            update({ success: (next as "true" | "false" | null) ?? "" })
          }
          placeholder="Any"
          size="xs"
          value={value.success || null}
          w={120}
        />
      </Group>

      <Group align="flex-end" gap="xs" wrap="wrap">
        <DateInput
          aria-label="From date"
          clearable
          label="From"
          onChange={(next) =>
            update({ dateFrom: formatDateParam(next as Date | null) })
          }
          placeholder="Gregorian"
          size="xs"
          value={parseDateParam(value.dateFrom)}
          valueFormat="D MMM YYYY"
          w={140}
        />
        <DateInput
          aria-label="To date"
          clearable
          label="To"
          onChange={(next) =>
            update({ dateTo: formatDateParam(next as Date | null) })
          }
          placeholder="Gregorian"
          size="xs"
          value={parseDateParam(value.dateTo)}
          valueFormat="D MMM YYYY"
          w={140}
        />
        <TextInput
          aria-label="Filter by fiscal year"
          error={validation.fiscalYearError}
          label="Fiscal year"
          onChange={(event) =>
            update({ fiscalYear: event.currentTarget.value })
          }
          placeholder={FISCAL_YEAR_PLACEHOLDER}
          size="xs"
          value={value.fiscalYear}
          w={110}
        />
        <Select
          aria-label="Order"
          data={ORDER_OPTIONS}
          label="Order"
          onChange={(next) =>
            update({ order: (next as AuditFilterState["order"]) ?? "desc" })
          }
          size="xs"
          value={value.order}
          w={130}
        />
        {hasActiveAuditFilters(value) ? (
          <Button onClick={clearAll} size="xs" variant="subtle">
            Clear filters
          </Button>
        ) : null}
      </Group>

      {validation.dateRangeError ? (
        <Text c="red" fz="xs">
          {validation.dateRangeError}
        </Text>
      ) : (
        <Text c="dimmed" fz="xs">
          {DATE_FILTER_NOTE}
        </Text>
      )}

      {facetsUnavailable ? (
        <Group gap="xs">
          <Text c="dimmed" fz="xs">
            App, action, entity type and actor type filters could not load.
          </Text>
          <Button onClick={() => facets.refetch()} size="xs" variant="subtle">
            Try again
          </Button>
        </Group>
      ) : null}
    </Stack>
  );
}
