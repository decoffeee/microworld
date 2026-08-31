"use client";

import {
  Alert,
  Badge,
  Button,
  Card,
  Group,
  Skeleton,
  Stack,
  Text,
  modals,
} from "@peppermint/ui";
import {
  ArrowClockwiseIcon,
  InfoIcon,
  ShieldCheckIcon,
  WarningIcon,
  XIcon,
} from "@peppermint/ui/icons";

import {
  SESSION_LIFETIME_NOTICE,
  SESSION_LIMIT_NOTICE,
  useRevokeSession,
  useSessions,
  type AccountSession,
} from "@/modules/core/auth";

const ICON_SIZE = 14;
const SKELETON_ROWS = 3;

/**
 * Every device this account is currently signed in on.
 *
 * **The one question:** if a sign-out was a surprise, is the explanation
 * visible here? That is why the two notices below the list are not optional
 * copy — `SESSION_LIMIT_NOTICE` names the silent-eviction-on-a-sixth-device
 * rule, and `SESSION_LIFETIME_NOTICE` names the two clocks (idle, absolute)
 * that end a session with nobody clicking anything. Without them, a device
 * that vanished from this list would look like a bug rather than a fact
 * about how sessions work here.
 *
 * The current session carries a `current` chip and **no End control** — a
 * button that would sign out the device reading it is either a trap or a
 * worse way to spell "sign out," and the account menu already owns that.
 *
 * There is deliberately no "sign out everywhere" action anywhere on this
 * card. Changing the password is the only act that ends every other
 * session (see `PasswordCard`); a second control that quietly did the same
 * thing under a different label would be a lie about what it does.
 *
 * ### Output contract
 * - loading → skeleton rows
 * - request-failed → inline notice + retry, list omitted
 * - empty → N/A in practice (a signed-in operator has at least this
 *   session) but rendered defensively — an empty response should read as
 *   "no other sessions," not as a blank card
 * - permission-denied → N/A; `GET /auth/sessions/` is scoped to the caller,
 *   there is no broader access to deny
 * - read-only → N/A; ending a session is the only action and it's always on
 * - archived / conflicting-edits → N/A; sessions aren't records with a
 *   lifecycle beyond active/ended
 */
export function SessionsCard() {
  const sessions = useSessions();
  const revoke = useRevokeSession();

  return (
    <Card component="section" padding="md" radius="md" withBorder>
      <Group gap={6} mb="sm">
        <ShieldCheckIcon aria-hidden size={ICON_SIZE} />
        <Text fw={600} size="xs" tt="uppercase">
          Where you are signed in
        </Text>
      </Group>

      <SessionsBody
        error={sessions.error}
        loading={sessions.isPending}
        onEnd={(id) => revoke.mutate(id)}
        onRetry={() => void sessions.refetch()}
        pendingId={revoke.isPending ? revoke.variables : undefined}
        sessions={sessions.data}
      />

      <Alert
        color="blue"
        icon={<InfoIcon aria-hidden size={16} />}
        mt="md"
        variant="light"
      >
        {SESSION_LIMIT_NOTICE}
      </Alert>

      <Text c="dimmed" mt="sm" size="xs">
        {SESSION_LIFETIME_NOTICE}
      </Text>
    </Card>
  );
}

interface SessionsBodyProps {
  sessions: AccountSession[] | undefined;
  loading: boolean;
  error: Error | null;
  onRetry: () => void;
  onEnd: (id: string) => void;
  /** The session currently being ended, so only its own button shows pending. */
  pendingId: string | undefined;
}

function SessionsBody({
  sessions,
  loading,
  error,
  onRetry,
  onEnd,
  pendingId,
}: SessionsBodyProps) {
  if (loading) {
    return (
      <Stack gap={8}>
        {Array.from({ length: SKELETON_ROWS }, (_, i) => (
          <Skeleton height={44} key={i} radius="sm" />
        ))}
      </Stack>
    );
  }

  if (error) {
    return (
      <Stack align="flex-start" gap={6}>
        <Group c="red" gap={6} wrap="nowrap">
          <WarningIcon aria-label="Failed" size={ICON_SIZE} />
          <Text size="xs">Couldn&apos;t load your sessions.</Text>
        </Group>
        <Button
          leftSection={<ArrowClockwiseIcon size={12} />}
          onClick={onRetry}
          size="compact-xs"
          variant="subtle"
        >
          Try again
        </Button>
      </Stack>
    );
  }

  if (!sessions || sessions.length === 0) {
    return (
      <Text c="dimmed" size="xs">
        No other sessions to show.
      </Text>
    );
  }

  return (
    <Stack gap={8}>
      {sessions.map((session) => (
        <SessionRow
          key={session.id}
          onEnd={() => onEnd(session.id)}
          pending={pendingId === session.id}
          session={session}
        />
      ))}
    </Stack>
  );
}

function SessionRow({
  session,
  pending,
  onEnd,
}: {
  session: AccountSession;
  pending: boolean;
  onEnd: () => void;
}) {
  const confirmEnd = () =>
    modals.openConfirmModal({
      title: "End this session?",
      children: (
        <Text size="sm">
          <strong>{session.device}</strong> will be signed out immediately.
          Ending your own session needs no further reason.
        </Text>
      ),
      labels: { confirm: "End session", cancel: "Keep it" },
      confirmProps: { color: "red" },
      // The theme zeroes modal body padding; a confirm modal is the one case
      // CLAUDE.md restores it through `styles`, on `inner`.
      styles: { inner: { padding: "var(--mantine-spacing-md)" } },
      onConfirm: onEnd,
    });

  return (
    <Group
      bg={session.isCurrent ? "var(--mantine-color-teal-0)" : undefined}
      gap="sm"
      justify="space-between"
      p="xs"
      style={{
        border: "1px solid var(--mantine-color-gray-3)",
        borderRadius: "var(--mantine-radius-sm)",
      }}
      wrap="nowrap"
    >
      <Stack gap={2}>
        <Text fw={session.isCurrent ? 600 : 500} size="xs">
          {session.isCurrent ? "This device · " : ""}
          {session.device} · {session.ipAddress}
        </Text>
        <Text c="dimmed" size="xs">
          signed in {session.signedInAt} · active {session.lastActiveAt}
          {/* "Refreshed" reads like a past-tense failure and is the opposite:
              the session is live, not expired. Said in words, not implied by
              the absence of a warning. */}
          {session.hasRefreshed ? " · live session, refreshed since" : ""}
        </Text>
      </Stack>

      {session.isCurrent ? (
        <Badge color="teal" size="sm" variant="light">
          current
        </Badge>
      ) : (
        <Button
          color="red"
          leftSection={<XIcon size={12} />}
          loading={pending}
          onClick={confirmEnd}
          size="compact-xs"
          variant="subtle"
        >
          End
        </Button>
      )}
    </Group>
  );
}
