"use client";

import { Group, Stack, Text, Title } from "@peppermint/ui";
import { IdentificationCardIcon } from "@peppermint/ui/icons";

import {
  ACCOUNTS_REFUSAL_BODY,
  ACCOUNTS_REFUSAL_TITLE,
} from "../../accounts.constants";

/**
 * What an `admin` sees on `/accounts` or `/accounts/[id]`.
 *
 * `authenticate` §7, verbatim: *"an admin-portal client should not render
 * account management at all for an admin session."* The nav row is hidden
 * for exactly this reason (the orchestrator's job, via `useIsSuperadmin()` on
 * the rail) — but a direct navigation, a bookmark, or a stale link still has
 * to land somewhere, and it is not a blank table and not a 403 toast. This
 * screen names **who can** make the change, which is the one thing a bare
 * refusal never says.
 *
 * Both routes render it identically — the list and the detail page share
 * this component rather than each writing its own copy of the same sentence.
 *
 * ### Output contract
 *
 * This *is* the permission-denied state for the whole module. Every other
 * state is N/A: it reads nothing and owns no record.
 */
export function AccountsRefusal() {
  return (
    <Stack align="flex-start" gap="sm" maw={480} p="xl">
      <Group gap="xs">
        <IdentificationCardIcon aria-hidden size={20} />
        <Title order={1} size="h4">
          {ACCOUNTS_REFUSAL_TITLE}
        </Title>
      </Group>
      <Text c="dimmed" size="sm">
        {ACCOUNTS_REFUSAL_BODY}
      </Text>
    </Stack>
  );
}
