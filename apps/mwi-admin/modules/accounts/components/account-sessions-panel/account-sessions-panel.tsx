"use client";

import { Button, Group, Skeleton, Stack, Table, Text } from "@peppermint/ui";
import { ClockIcon, DeviceMobileIcon } from "@peppermint/ui/icons";

import { formatGregorianDateTime } from "@/lib/bs";

import { SESSIONS_ACTIVE_ONLY_NOTE } from "../../accounts.constants";
import {
  useAccountSessions,
  useRevokeAccountSessions,
} from "../../accounts.hooks";
import type { AccountSessionsPanelProps } from "./account-sessions-panel.types";

const ICON_SIZE = 13;

/**
 * This account's active sessions — every device it is signed in on, and the
 * two ways to end that.
 *
 * ## Active only, same as `core/auth`'s own `DevicesSection`
 *
 * `authenticate` §3: both session lists return active sessions only, so
 * `is_active`/`revoked_reason`/`revoked_at` are constants here too — no
 * status column, no reason column, same reasoning as `/security`'s "your
 * active devices" framing.
 *
 * ## Two controls, not three — there is no "this device"
 *
 * `DevicesSection` offers a third mode (`others_only`) because the caller is
 * looking at their **own** sessions and "everywhere but this one" is a real
 * distinction there. Here the caller is a superadmin looking at somebody
 * else's devices — none of them is "this one" from the caller's seat, and
 * `AdminRevokeSessionsInput` has no `others_only` field to send even if the
 * UI offered it (`authenticate` §7: that option is self-service only). So
 * this panel offers exactly the two modes the endpoint has: one session, or
 * all of them.
 *
 * ## Neither revoke asks for confirmation
 *
 * Ending a session here does not end the caller's own — it is reversible by
 * the account holder signing in again, the same "safe, reversible act" case
 * `DevicesSection` makes for its own "others" button. The consequential path
 * for this account is the block control and the guided sequence, both of
 * which already carry their own confirmations.
 *
 * ### Output contract
 *
 * Loading is skeleton rows shaped like the table. Empty says the account has
 * no active session, which is an ordinary state here (unlike `/security`,
 * where it cannot happen). Request-failed is inline with retry.
 * Pending-mutation is each button's own. Permission-denied is N/A — the page
 * above already gated the whole module.
 */
export function AccountSessionsPanel({ accountId }: AccountSessionsPanelProps) {
  const sessions = useAccountSessions(accountId);
  const revoke = useRevokeAccountSessions(accountId);

  if (sessions.isPending) {
    return (
      <Stack gap="xs">
        {[0, 1, 2].map((row) => (
          <Skeleton height={34} key={row} radius="sm" />
        ))}
      </Stack>
    );
  }

  if (sessions.isError) {
    return (
      <Stack align="flex-start" gap="xs">
        <Text size="sm">The sessions on this account could not be loaded.</Text>
        <Button
          loading={sessions.isFetching}
          onClick={() => void sessions.refetch()}
          size="xs"
          variant="default"
        >
          Try again
        </Button>
      </Stack>
    );
  }

  const rows = sessions.data ?? [];

  return (
    <Stack gap="sm">
      <Text c="dimmed" size="xs">
        {SESSIONS_ACTIVE_ONLY_NOTE}
      </Text>

      {rows.length === 0 ? (
        <Text size="sm">This account has no active session right now.</Text>
      ) : (
        <>
          <Table highlightOnHover horizontalSpacing="xs" verticalSpacing="xs">
            <Table.Thead>
              <Table.Tr>
                <Table.Th>
                  <HeaderCell
                    icon={<DeviceMobileIcon aria-hidden size={ICON_SIZE} />}
                    label="Device"
                  />
                </Table.Th>
                <Table.Th>
                  <HeaderCell label="IP address" />
                </Table.Th>
                <Table.Th>
                  <HeaderCell
                    icon={<ClockIcon aria-hidden size={ICON_SIZE} />}
                    label="Last used"
                  />
                </Table.Th>
                <Table.Th />
              </Table.Tr>
            </Table.Thead>

            <Table.Tbody>
              {rows.map((session) => (
                <Table.Tr key={session.id}>
                  <Table.Td>
                    <Text size="xs">{session.device_name || "Unnamed"}</Text>
                  </Table.Td>
                  <Table.Td>
                    <Text ff="var(--font-mono)" size="xs">
                      {session.ip_address ?? "—"}
                    </Text>
                  </Table.Td>
                  <Table.Td>
                    <Text size="xs">
                      {formatGregorianDateTime(session.last_used_at)}
                    </Text>
                  </Table.Td>
                  <Table.Td align="right">
                    <Button
                      loading={revoke.isPending}
                      onClick={() => revoke.mutate({ session_id: session.id })}
                      size="compact-xs"
                      variant="subtle"
                    >
                      Sign out
                    </Button>
                  </Table.Td>
                </Table.Tr>
              ))}
            </Table.Tbody>
          </Table>

          <Button
            loading={revoke.isPending}
            onClick={() => revoke.mutate({})}
            size="xs"
            style={{ alignSelf: "flex-start" }}
            variant="default"
          >
            Sign out everywhere
            {rows.length > 1 ? ` (${rows.length} devices)` : ""}
          </Button>
        </>
      )}
    </Stack>
  );
}

function HeaderCell({
  icon,
  label,
}: {
  icon?: React.ReactNode;
  label: string;
}) {
  return (
    <Group gap={4} wrap="nowrap">
      {icon ? (
        <Text c="dimmed" span style={{ lineHeight: 0 }}>
          {icon}
        </Text>
      ) : null}
      <Text c="dimmed" size="xs" tt="uppercase">
        {label}
      </Text>
    </Group>
  );
}
