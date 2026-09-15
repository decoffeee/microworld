"use client";

import { useRouter } from "next/navigation";

import {
  Badge,
  Button,
  Group,
  modals,
  Skeleton,
  Stack,
  Table,
  Text,
} from "@peppermint/ui";
import { ClockIcon, DeviceMobileIcon } from "@peppermint/ui/icons";

import { formatGregorianDateTime } from "@/lib/bs";
import {
  DEVICE_LIMIT_NOTE,
  DEVICES_ACTIVE_ONLY_NOTE,
  SIGN_IN_PATH,
  useRevokeSessions,
  useSessions,
} from "@/modules/core/auth";
import type { Session } from "@/modules/core/auth";
import { readOrCreateDeviceId } from "@/modules/core/auth/auth.storage";
import { useAuthStore } from "@/stores/authStore";

const ICON_SIZE = 13;

/**
 * Where you are signed in, and how to stop being.
 *
 * ## It is a list of devices, not a list of sessions
 *
 * `authenticate` §3: both session endpoints *"return **active sessions
 * only**"*. So in every response `is_active` is `true`, `revoked_reason` is
 * `""`, and `revoked_at` is `null` — the model documents nine revoke reasons and
 * **no endpoint ever returns one**.
 *
 * The plan asked for a `statusColumn(is_active)` and nine `revoked_reason`
 * badges. Both would be columns of a single constant value, and worse than
 * useless: they would imply this list shows history, so an operator looking for
 * *why* a device disappeared would search a table that structurally cannot
 * answer. Neither is built, and the section is titled **"Your devices"** rather
 * than "Sessions" for the same reason. That gap is open question 36.
 *
 * ## Three controls, because the endpoint has three modes
 *
 * `POST /auth/sessions/revoke/` takes `{ session_id }`, `{ others_only: true }`,
 * or `{}` — that one device, everything *but* this one, or everything.
 *
 * The middle mode is the one the plan omitted and the one a person actually
 * reaches for: *"I left my laptop somewhere."* Without it they would have to
 * revoke rows one at a time, or sign themselves out along with everyone else.
 *
 * ## Only the third needs a confirmation
 *
 * Revoking another device is reversible by signing in on it again — frequent
 * enough and cheap enough to be a plain button (`.claude/DESIGN.md` §1.5, and
 * Part 3's modifier: speed outranks clarity for safe, reversible acts).
 *
 * Revoking **this** device ends the session you are using. That is the one
 * irreversible-from-here action on the screen, so it gets a confirmation that
 * **states the consequence** rather than asking for certainty
 * (`.claude/DESIGN.md` §1.10).
 *
 * It is `modals.openConfirmModal`, **not** `openReasonConfirmModal`. The
 * framework primitive requires a reason of at least ten characters and sends it
 * to the caller — and `POST /auth/sessions/revoke/` takes **no reason**. Asking
 * for one would mean demanding a sentence that goes nowhere, on the way to an
 * action the operator is performing on themselves. The reason primitive is
 * right where a reason is recorded against somebody else's record; this is not
 * that.
 *
 * ## No pagination, no sort, no filters
 *
 * The endpoint offers none, and at a ceiling of three rows there is nothing to
 * offer. `DataTableShell` would be furniture around a three-row table.
 *
 * ### Output contract
 *
 * Loading is three skeleton rows, shaped like the table they replace. Empty
 * cannot happen while signed in — the current session is always one row — so it
 * renders as a diagnostic rather than a friendly nudge. Request-failed is inline
 * with a retry. Pending-mutation is the pressed button's own. Permission-denied
 * is N/A: it is always your own account.
 */
export function DevicesSection() {
  const router = useRouter();
  const sessions = useSessions();
  const revoke = useRevokeSessions();
  const clearSession = useAuthStore((state) => state.signOut);

  // Which row is this browser. The server does not mark it, but it echoes the
  // `device_id` this browser sent at login — so the match is exact rather than
  // a guess from the user agent or the most recent `last_used_at`.
  const thisDeviceId = readOrCreateDeviceId();

  const rows = sessions.data ?? [];
  const others = rows.filter((row) => row.device_id !== thisDeviceId);

  /** Ends the local session too, for a revoke that included this device. */
  const signOutLocally = () => {
    clearSession();
    router.replace(SIGN_IN_PATH);
  };

  const revokeOne = (session: Session) => {
    const isThisDevice = session.device_id === thisDeviceId;

    if (!isThisDevice) {
      revoke.mutate({ session_id: session.id });
      return;
    }

    modals.openConfirmModal({
      title: "Sign out this device?",
      // States what happens, not "are you sure".
      children: (
        <Text size="sm">
          You are using this device now. Signing it out ends this session and
          returns you to the sign-in screen.
        </Text>
      ),
      labels: { confirm: "Sign out this device", cancel: "Keep me signed in" },
      confirmProps: { color: "red" },
      // The shared theme zeroes modal body padding, and `openConfirmModal` has
      // no content wrapper to put it back on — so it goes on `styles.inner`,
      // which is the documented seam for this one case
      // (CLAUDE.md → Styling → Modals).
      styles: { inner: { padding: "var(--mantine-spacing-md)" } },
      onConfirm: () =>
        revoke.mutate(
          { session_id: session.id },
          { onSuccess: signOutLocally },
        ),
    });
  };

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
        <Text size="sm">Your devices could not be loaded.</Text>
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

  return (
    <Stack gap="sm">
      <Text c="dimmed" size="xs">
        {DEVICES_ACTIVE_ONLY_NOTE} {DEVICE_LIMIT_NOTE}
      </Text>

      {rows.length === 0 ? (
        // Not reachable on the happy path: you are reading this from a session,
        // so at least one row exists. If it happens, the list is wrong rather
        // than empty — say that instead of "no devices yet".
        <Text size="sm">
          No devices came back, even though you are signed in on this one.
          Reload the page.
        </Text>
      ) : (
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
            {rows.map((session) => {
              const isThisDevice = session.device_id === thisDeviceId;
              return (
                <Table.Tr key={session.id}>
                  <Table.Td>
                    <Group gap={6} wrap="nowrap">
                      <Text size="xs">{session.device_name || "Unnamed"}</Text>
                      {isThisDevice ? (
                        <Badge color="ink" size="xs" variant="light">
                          This device
                        </Badge>
                      ) : null}
                    </Group>
                  </Table.Td>

                  <Table.Td>
                    {/* An em dash, not a blank: `ip_address` is genuinely
                        nullable (§4), and an empty cell reads as a fault. */}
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
                      onClick={() => revokeOne(session)}
                      size="compact-xs"
                      variant="subtle"
                    >
                      Sign out
                    </Button>
                  </Table.Td>
                </Table.Tr>
              );
            })}
          </Table.Tbody>
        </Table>
      )}

      {/* The mode the plan omitted, and the one somebody reaches for after
          losing a device. Hidden when there is nothing else to sign out, rather
          than shown as a button that would revoke zero sessions. */}
      {others.length > 0 ? (
        <Button
          loading={revoke.isPending}
          onClick={() => revoke.mutate({ others_only: true })}
          size="xs"
          style={{ alignSelf: "flex-start" }}
          variant="default"
        >
          Sign out everywhere else
          {others.length > 1 ? ` (${others.length} devices)` : ""}
        </Button>
      ) : null}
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
