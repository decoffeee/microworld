import { dateColumn } from "@peppermint/admin";
import type { DataTableShellColumn } from "@peppermint/admin";
import { Badge, Text } from "@peppermint/ui";

import { formatGregorianDateTime } from "@/lib/bs";

import { CHANGE_TYPE_LABELS, CREATED_BY_LABELS } from "./policy.constants";
import type { PolicyChangeLog } from "./policy.types";

/**
 * The change log's columns — the only paginated sub-resource, so the only
 * place in this module a `DataTableShell` fits.
 *
 * `created_at` is a **raw** ISO timestamp — `policy_engine` has no BS twin
 * (unlike `orders`/`audit`), so `dateColumn`'s `format` is required here;
 * `usage-doc/admin/columns.md`: "Pass `format` only when your row really
 * holds raw data," which this one does.
 *
 * `change_type` has 14 values with no tone semantics the digest assigns (it
 * is not a lifecycle status), so it renders as a plain word via
 * `CHANGE_TYPE_LABELS`, not `statusColumn` — a `StatusToneMap` would have to
 * invent a colour meaning nothing in the digest says.
 */
export const CHANGELOG_COLUMNS: DataTableShellColumn<PolicyChangeLog>[] = [
  dateColumn<PolicyChangeLog>({
    accessor: "created_at",
    // Wrapped rather than passed directly: `format` is typed
    // `(value: unknown) => ReactNode`, and `formatGregorianDateTime` takes a
    // string. Same wrapper as `stock.columns.tsx`.
    format: (value) =>
      formatGregorianDateTime(typeof value === "string" ? value : undefined),
    title: "When",
  }),
  {
    accessor: "change_type",
    title: "Change",
    render: (row) => (
      <Badge color="gray" size="xs" variant="outline">
        {CHANGE_TYPE_LABELS[row.change_type]}
      </Badge>
    ),
  },
  {
    accessor: "summary",
    title: "Summary",
    render: (row) => (
      <Text fz="xs" lineClamp={2}>
        {row.summary || "—"}
      </Text>
    ),
  },
  {
    accessor: "created_by_type",
    title: "By",
    render: (row) => (
      <Text fz="xs">
        {CREATED_BY_LABELS[row.created_by_type]}
        {row.created_by_identifier ? ` · ${row.created_by_identifier}` : ""}
      </Text>
    ),
  },
  {
    accessor: "branch_name",
    title: "Branch",
    render: (row) => (
      <Text c="dimmed" ff="var(--font-mono)" fz="xs">
        {row.branch_name || "—"}
      </Text>
    ),
  },
];
