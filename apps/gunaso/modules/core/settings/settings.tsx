"use client";

import { ModuleErrorBoundary } from "@peppermint/admin";
import { SimpleGrid, Stack, Text } from "@peppermint/ui";

import { useSessionUser } from "@/modules/core/auth";

import { AccountCard, PasswordCard, SessionsCard } from "./components";

/**
 * Settings — "your account and where you are signed in."
 *
 * **The one question:** what is true about this account, and what can this
 * operator actually do about it? Two of the three cards are pure fact
 * (identity, sessions); the third is the single lever the operator has over
 * either of them (their own password). Nothing here reaches into anyone
 * else's account — there's no admin surface, no role editor, no user list.
 * That is a different, staff-elevated screen this one deliberately isn't.
 *
 * Left column reads top-to-bottom as "who you are, then what you can
 * change"; the right column is "where that identity is currently signed
 * in" — a second axis on the same account, not a fourth step in the left
 * column's sequence. That's why it sits beside the other two rather than
 * under them.
 *
 * `useSessionUser` is called here, once, and handed down — `AccountCard`
 * stays presentational, matching the dashboard's tile convention
 * (`ModuleDashboard` fetches, tiles render). `PasswordCard` and
 * `SessionsCard` own their own hooks (`useChangePassword`,
 * `useSessions` + `useRevokeSession`) because nothing else on this page
 * needs that data — lifting it here would only hand it straight back down.
 *
 * ### Output contract
 * Each card resolves its own loading / request-failed / empty state (see
 * their individual docblocks). At the module level: permission-denied is
 * N/A — every signed-in operator reaches their own settings, there is no
 * narrower scope to deny. Read-only / archived / conflicting-edits are N/A
 * for the page as a whole; where they'd apply (the account card) they are
 * handled at the card level instead.
 */
export function ModuleSettings() {
  const user = useSessionUser();

  return (
    <ModuleErrorBoundary moduleName="settings">
      {/* AdminShell.Main carries no padding — pages own their own gutter. */}
      <Stack gap="lg" p="md">
        <Stack gap={2}>
          <Text fw={700} size="lg">
            Settings
          </Text>
          <Text c="dimmed" size="sm">
            Your account and where you are signed in.
          </Text>
        </Stack>

        <SimpleGrid cols={{ base: 1, md: 2 }} spacing="md">
          <Stack gap="md">
            <AccountCard user={user} />
            <PasswordCard />
          </Stack>

          <SessionsCard />
        </SimpleGrid>
      </Stack>
    </ModuleErrorBoundary>
  );
}

export default ModuleSettings;
