"use client";

import { Button, Group, Stack, Text, Title } from "@peppermint/ui";
import { UserFocusIcon } from "@phosphor-icons/react/dist/csr/UserFocus";

import { tokens } from "@/config/design";
import type { NoProfileNoticeProps } from "./NoProfileNotice.types";

/**
 * Shown when the signed-in account has no employee profile.
 *
 * This is a dead end by design, not a bug to route around: `profiles` has no
 * self-service create path, so the subject genuinely cannot make their own —
 * HR creates it against an accepted organization membership. Presenting an
 * empty editor here would let someone fill in a form that has nowhere to go.
 *
 * The recovery path is a person, so the screen says so and offers a retry for
 * the case where HR is creating it while the user waits.
 */
export function NoProfileNotice({ onRetry, onSignOut }: NoProfileNoticeProps) {
  return (
    <Stack align="center" gap="md" maw={420} mx="auto" py="xl">
      <Text c={tokens.brand} aria-hidden>
        <UserFocusIcon size={32} weight="duotone" />
      </Text>
      <Stack gap={6} align="center">
        <Title order={3} fz="lg">
          Your profile hasn&apos;t been set up yet
        </Title>
        <Text size="sm" c="dimmed" ta="center">
          Someone in HR needs to create your employee record before you can fill
          it in. Ask them to set it up, then come back to this page.
        </Text>
      </Stack>
      <Group gap="sm">
        <Button variant="light" color="brand" onClick={onRetry}>
          Check again
        </Button>
        <Button variant="subtle" color="gray" onClick={onSignOut}>
          Sign out
        </Button>
      </Group>
    </Stack>
  );
}
