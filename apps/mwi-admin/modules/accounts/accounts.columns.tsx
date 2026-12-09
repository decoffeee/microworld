"use client";

import Link from "next/link";

import {
  booleanColumn,
  dateColumn,
  statusColumn,
  type DataTableShellColumn,
} from "@peppermint/admin";
import { Anchor, Text } from "@peppermint/ui";
import {
  AtIcon,
  CheckCircleIcon,
  ClockIcon,
  EnvelopeSimpleIcon,
  IdentificationCardIcon,
  LockKeyIcon,
  NoteIcon,
  PulseIcon,
  ShieldCheckIcon,
} from "@peppermint/ui/icons";

import { Mono } from "@/components";
import { formatGregorianDateTime } from "@/lib/bs";

import { AUTHORITY_TONES, AUTH_EVENT_TONES } from "./accounts.constants";
import type { AccountAdmin, AuthEvent } from "./accounts.types";

/**
 * The two column sets the requirements doc fixes for this module: the queue
 * (`decisions.md` §6's `/accounts` row) and the profile's activity timeline.
 * Every column carries an icon — `statusColumn`/`dateColumn`/`booleanColumn`
 * do not accept one, so each is spread and the icon added after, same
 * pattern as `customers.columns.tsx`.
 */

/**
 * The queue. `display_name` leads and is the only link — `username` follows
 * as the credential, in `Mono` so it reads as an identifier rather than a
 * name. **The three booleans are the whole point of the screen** — whose
 * access is in a bad state — so `is_active`, `mfa_enabled` and
 * `must_change_password` are columns, not something buried on the detail
 * page.
 *
 * No `sortable` and no `filter` anywhere: the list endpoint takes neither
 * (`authenticate` §3, and the requirements doc's own "no tabs, no filters —
 * the endpoint takes none").
 */
/**
 * The queue's columns, built against the signed-in account's own id.
 *
 * ## Why the name is not always a link
 *
 * `authenticate` §3 makes `AUTH_USER_NOT_FOUND` **enumeration-safe**: it never
 * says whether the target is outside your tier, does not exist, or *is you*.
 * That is right for the server — but this row already carries
 * `authority_type`, and the store already knows who is signed in, so the screen
 * **does** know the two cases that cannot be managed:
 *
 * - a `superadmin` row, because the hierarchy is one tier deep and nobody
 *   manages a superadmin; and
 * - your own row, because you are not below yourself either.
 *
 * Offering a link the screen knows will 404 spends the operator's click to
 * teach them nothing. Rendering the name as plain text alongside the
 * `authority_type` column — which is right there, saying *superadmin* — makes
 * the same rule legible without the dead end. Enumeration safety is not weakened
 * by this: neither fact is inferred from a refusal, and both were in the list
 * response already.
 */
export function buildAccountColumns(
  selfId: string | undefined,
): DataTableShellColumn<AccountAdmin>[] {
  return [
    {
      accessor: "display_name",
      title: "Person",
      icon: IdentificationCardIcon,
      render: (row) => {
        const manageable =
          row.authority_type !== "superadmin" && row.id !== selfId;
        const name = row.display_name || "—";

        return manageable ? (
          <Anchor component={Link} fz="xs" href={`/accounts/${row.id}`}>
            {name}
          </Anchor>
        ) : (
          <Text fz="xs">{name}</Text>
        );
      },
    },
    {
      accessor: "username",
      title: "Username",
      icon: AtIcon,
      render: (row) => <Mono>{row.username}</Mono>,
    },
    {
      ...statusColumn<AccountAdmin, AccountAdmin["authority_type"]>({
        accessor: "authority_type",
        title: "Tier",
        tones: AUTHORITY_TONES,
      }),
      icon: PulseIcon,
    },
    {
      accessor: "email",
      title: "Email",
      icon: EnvelopeSimpleIcon,
    },
    {
      ...booleanColumn<AccountAdmin>({
        accessor: "is_active",
        title: "Access",
        trueLabel: "Active",
        falseLabel: "Blocked",
      }),
      icon: CheckCircleIcon,
    },
    {
      ...booleanColumn<AccountAdmin>({
        accessor: "mfa_enabled",
        title: "MFA",
        trueLabel: "On",
        falseLabel: "Off",
      }),
      icon: ShieldCheckIcon,
    },
    {
      ...booleanColumn<AccountAdmin>({
        accessor: "must_change_password",
        title: "Must change password",
        trueLabel: "Yes",
        falseLabel: "—",
      }),
      icon: LockKeyIcon,
    },
    {
      ...dateColumn<AccountAdmin>({
        accessor: "last_login",
        title: "Last login",
        emptyLabel: "Never",
        // `last_login` has no BS twin in `authenticate` §4 — a plain ISO
        // string, so `dateColumn`'s "rendered as given" default would show it
        // unformatted (same reasoning as `customers.columns.tsx`).
        format: (value) =>
          formatGregorianDateTime(
            typeof value === "string" ? value : undefined,
          ),
      }),
      icon: ClockIcon,
    },
  ];
}

/**
 * The account's activity timeline — `AuthEvent[]`, newest first, paginated,
 * seventeen `event_type` values. Server order, so no `sortable` here either.
 */
export const ACCOUNT_EVENT_COLUMNS: DataTableShellColumn<AuthEvent>[] = [
  {
    ...dateColumn<AuthEvent>({
      accessor: "created_at",
      title: "When",
      format: (value) =>
        formatGregorianDateTime(typeof value === "string" ? value : undefined),
    }),
    icon: ClockIcon,
  },
  {
    ...statusColumn<AuthEvent, AuthEvent["event_type"]>({
      accessor: "event_type",
      title: "Event",
      tones: AUTH_EVENT_TONES,
    }),
    icon: PulseIcon,
  },
  {
    accessor: "actor_username",
    title: "By",
    icon: IdentificationCardIcon,
    // `null` is a system actor (§4) — a token refresh, the boot bootstrap —
    // never rendered as a blank cell, which would read as missing data.
    render: (row) => <Text fz="xs">{row.actor_username ?? "System"}</Text>,
  },
  {
    ...booleanColumn<AuthEvent>({
      accessor: "success",
      title: "Outcome",
      trueLabel: "Succeeded",
      falseLabel: "Failed",
    }),
    icon: CheckCircleIcon,
  },
  {
    accessor: "reason",
    title: "Reason",
    icon: NoteIcon,
    render: (row) => <Text fz="xs">{row.reason || "—"}</Text>,
  },
];
