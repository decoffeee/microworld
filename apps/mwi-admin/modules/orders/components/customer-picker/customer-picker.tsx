"use client";

import { useState } from "react";

import { Select, Stack, Text, useDebouncedValue } from "@peppermint/ui";

import { useCustomerSearch } from "../../orders.hooks";
import type { CustomerPickerProps } from "./customer-picker.types";

/**
 * Who the order is for — a **server** search, not a client filter.
 *
 * `GET /customers/admin/` is paginated and `?q=` covers **name, email and
 * phone**, typo-tolerant on the name (`customers` §3). A shop will have more
 * customers than one page holds, so filtering a fetched page would silently miss
 * most of them — the failure being an operator who cannot find a customer who
 * is definitely there.
 *
 * Debounced at 300ms, which is the same figure `DataTableWrapper` uses for its
 * own server filters; matching it means the two feel like one application.
 *
 * ## It reads the selection back
 *
 * On selection the picker shows **name, email and phone** underneath. That is
 * not decoration: this form is filled while the customer is on the phone, and
 * the operator needs to read the details back to catch the wrong Sita *before*
 * the order exists — afterwards there is no way to move an order between
 * customers.
 */
export function CustomerPicker({
  value,
  onChange,
  error,
  disabled,
}: CustomerPickerProps) {
  const [term, setTerm] = useState("");
  const [debounced] = useDebouncedValue(term, 300);
  const customers = useCustomerSearch(debounced);

  const rows = customers.data ?? [];
  const selected = rows.find((row) => row.id === value);

  return (
    <Stack gap={4}>
      <Select
        data={rows.map((row) => ({
          value: row.id,
          // The email is in the label as well as the read-back, because two
          // customers can share a name and the dropdown has to be usable
          // before anything is selected.
          label: `${row.name} · ${row.email}`,
        }))}
        description="Search by name, email or phone."
        disabled={disabled}
        error={error}
        label="Customer"
        nothingFoundMessage={
          customers.isPending ? "Searching…" : "No customer matches that."
        }
        onChange={(next) =>
          onChange(
            next ?? "",
            rows.find((row) => row.id === next),
          )
        }
        onSearchChange={setTerm}
        searchable
        searchValue={term}
        value={value || null}
      />

      {selected ? (
        // Read it back to the caller. The one moment a wrong customer is still
        // cheap to fix.
        <Text c="dimmed" size="xs">
          {selected.name} · {selected.email} · {selected.phone}
        </Text>
      ) : null}
    </Stack>
  );
}
