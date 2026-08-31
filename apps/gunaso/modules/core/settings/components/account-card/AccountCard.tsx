"use client";

import { Card, Group, Skeleton, Stack, Text } from "@peppermint/ui";
import { InfoIcon, UserCircleIcon } from "@peppermint/ui/icons";

import type { AccountCardProps } from "./AccountCard.types";

const ICON_SIZE = 14;

/** Username, full name, email, role — in that order, matching the wireframe. */
const ROW_LABELS = ["Username", "Full name", "Email", "Role"] as const;

/**
 * The ministry-owned facts about this account.
 *
 * **Text, not a disabled form.** A `TextInput` with `disabled` renders a
 * field that *looks* editable and isn't — the visual grammar of a form is "I
 * accept your changes," and a form nobody can submit lies about who is
 * allowed to change these values (an administrator, elsewhere, not here).
 * Rendering them as a plain key/value list makes the read-only-ness the
 * truth of the markup rather than a prop someone could flip later.
 *
 * Role has no field of its own on `SessionUser` — the account model is two
 * booleans, not a role system (see `auth.types.ts`) — so it is derived the
 * same way `LayoutStaff`'s user badge derives it, to keep the one sentence
 * of role vocabulary in the app in sync.
 *
 * ### Output contract
 * - loading → skeleton rows, while `user` is `null`
 * - request-failed → N/A; `useSessionUser` surfaces no error, it only ever
 *   resolves to the store's value or `null`
 * - empty / no-results → N/A; a signed-in operator always has these fields
 * - read-only → the entire card, deliberately, per the rule above
 * - permission-denied / archived / conflicting-edits → N/A; nothing here is
 *   scoped by permission and nothing here is edited
 */
export function AccountCard({ user }: AccountCardProps) {
  return (
    <Card component="section" padding="md" radius="md" withBorder>
      <Group gap={6} mb="sm">
        <UserCircleIcon aria-hidden size={ICON_SIZE} />
        <Text fw={600} size="xs" tt="uppercase">
          Your account
        </Text>
      </Group>

      {user ? (
        <AccountRows user={user} />
      ) : (
        <Stack gap={8}>
          {ROW_LABELS.map((label) => (
            <Skeleton height={16} key={label} radius="sm" width="70%" />
          ))}
        </Stack>
      )}

      <Group c="dimmed" gap={6} mt="md" wrap="nowrap" align="flex-start">
        <InfoIcon aria-hidden size={ICON_SIZE} style={{ marginTop: 2 }} />
        <Text size="xs">
          The ministry owns these fields. A correction goes through an
          administrator.
        </Text>
      </Group>
    </Card>
  );
}

function AccountRows({
  user,
}: {
  user: NonNullable<AccountCardProps["user"]>;
}) {
  const rows: Array<{ label: (typeof ROW_LABELS)[number]; value: string }> = [
    { label: "Username", value: user.username },
    { label: "Full name", value: user.fullName },
    { label: "Email", value: user.email },
    // There is no role field — the account model is two booleans. This is
    // the one place that vocabulary is spelled out, matching the badge in
    // LayoutStaff's shell header.
    {
      label: "Role",
      value: user.isSuperuser ? "Administrator" : "Registry staff",
    },
  ];

  return (
    <Stack gap={6}>
      {rows.map((row) => (
        <Group gap="sm" key={row.label} wrap="nowrap">
          <Text c="dimmed" flex="0 0 110px" size="xs">
            {row.label}
          </Text>
          <Text size="xs" style={{ flex: 1 }}>
            {row.value}
          </Text>
        </Group>
      ))}
    </Stack>
  );
}
