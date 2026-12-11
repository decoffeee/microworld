"use client";

import Link from "next/link";
import { useParams } from "next/navigation";

import {
  DataTableShell,
  FormSection,
  ModuleErrorBoundary,
  StatusBadge,
} from "@peppermint/admin";
import "@peppermint/ui/styles/datatable.css";
import {
  Anchor,
  Button,
  Group,
  Skeleton,
  Stack,
  Text,
  VisuallyHidden,
} from "@peppermint/ui";
import { ArrowLeftIcon, IdentificationCardIcon } from "@peppermint/ui/icons";

import { formatGregorianDateTime } from "@/lib/bs";
import { DEFAULT_PAGE_SIZE } from "@/lib/pagination";
import { useIsSuperadmin } from "@/lib/superadmin";

import * as api from "../../accounts.api";
import { ACCOUNT_EVENT_COLUMNS } from "../../accounts.columns";
import {
  ACCOUNT_ACCESS_TONES,
  ACCOUNT_NOT_FOUND_NOTE,
  AUTHORITY_TONES,
} from "../../accounts.constants";
import { useAccount } from "../../accounts.hooks";
import { accountEventKeys } from "../../accounts.keys";
import {
  AccountAccessControl,
  AccountProfileForm,
  AccountSessionsPanel,
  AccountsRefusal,
  SecureAccountPanel,
} from "../../components";
import type { AccountAdmin, AuthEvent } from "../../accounts.types";

/**
 * `/accounts/[id]` — one staff account: what it can do, whether it should
 * still be able to, and everything it has done.
 *
 * **The question:** who works here, and who needs their access fixed?
 *
 * ## The gate, again, and why it has to hold the fetch too
 *
 * Same reasoning as `accounts.tsx`: `useIsSuperadmin()` decides before
 * anything renders or fetches. `useAccount(id, isSuperadmin)`'s second
 * argument keeps the query off entirely for an `admin` who reaches this URL
 * directly — the point is not merely to hide the screen, it is that these are
 * the same eleven endpoints the digest says a 403 session should never touch.
 *
 * ## Header order is fixed: name, tier, access, then the guided sequence
 *
 * `decisions.md`'s `/accounts/[id]` note: *"Header (name, tier, access) →
 * **Secure this account** → Profile → Sessions → Activity."* Secure-this-
 * account sits directly under the header, above the ordinary profile edit,
 * because it is — per `authenticate` §9 — the single most consequential
 * thing on the screen, and a section an operator has to scroll past to find
 * is a section they will skip on the day it matters.
 *
 * ## One 404, three causes, one screen
 *
 * `AUTH_USER_NOT_FOUND` is "deliberately enumeration-safe" (§3) — it never
 * says which of "outside the tier", "does not exist", or "is yourself" is
 * true. `ACCOUNT_NOT_FOUND_NOTE` names all three rather than guessing, and
 * this is also where "nobody manages a superadmin" becomes something an
 * operator can actually see: clicking through to the seeded superadmin row in
 * the queue lands here.
 *
 * ## `key={id}` on the detail, not just the profile form
 *
 * `FormWrapper` inside `AccountProfileForm` reads `initial` once at mount,
 * and Next.js does not remount this page when only the `[id]` segment
 * changes. `key={id}` on `AccountDetail` forces a clean remount of the whole
 * subtree — the profile form, the sessions query, all of it — rather than
 * risking the second account's screen opening with the first account's
 * values still in a form field.
 *
 * ### Output contract
 *
 * Loading is a skeleton shaped like the real page. Not-found and
 * request-failed share one recovery screen — a removed account and a
 * mistyped id both need the same exit, and neither can be told apart from a
 * bare `AUTH_USER_NOT_FOUND`. Pending-mutation belongs to each section.
 * Permission-denied is the whole module, above.
 */
export function ModuleAccountView() {
  const isSuperadmin = useIsSuperadmin();
  const params = useParams<{ id: string }>();
  const id = params?.id ?? "";
  const account = useAccount(id, isSuperadmin);

  if (!isSuperadmin) {
    return (
      <ModuleErrorBoundary moduleName="Account">
        <VisuallyHidden component="h1">Account</VisuallyHidden>
        <AccountsRefusal />
      </ModuleErrorBoundary>
    );
  }

  return (
    <ModuleErrorBoundary moduleName="Account" resetKeys={[id]}>
      <VisuallyHidden component="h1">Account</VisuallyHidden>
      <Stack gap="md" p="lg">
        <Anchor component={Link} href="/accounts" size="xs">
          <Group gap={4} wrap="nowrap">
            <ArrowLeftIcon size={12} />
            All accounts
          </Group>
        </Anchor>

        {account.isPending ? (
          <AccountSkeleton />
        ) : account.isError || !account.data ? (
          <NotFoundNote onRetry={() => void account.refetch()} />
        ) : (
          <AccountDetail account={account.data} id={id} key={id} />
        )}
      </Stack>
    </ModuleErrorBoundary>
  );
}

/**
 * When and why it was blocked — the full reason, which the activity row cuts
 * at 100 characters. A reverted email change lands here too (1.6.0).
 */
function BlockedNote({ account }: { account: AccountAdmin }) {
  return (
    <Text c="red" fz="xs">
      Blocked {formatGregorianDateTime(account.blocked_at ?? undefined)}
      {account.blocked_reason ? ` — ${account.blocked_reason}` : ""}
    </Text>
  );
}

function AccountDetail({ account, id }: { account: AccountAdmin; id: string }) {
  return (
    <Stack gap="lg">
      <Stack gap={6}>
        <Group gap="sm" wrap="wrap">
          <Group gap={6} wrap="nowrap">
            <IdentificationCardIcon aria-hidden size={16} />
            <Text fw={700} fz="h4">
              {account.display_name || account.username}
            </Text>
          </Group>

          <StatusBadge tones={AUTHORITY_TONES} value={account.authority_type} />
          <StatusBadge
            tones={ACCOUNT_ACCESS_TONES}
            value={account.is_active ? "active" : "blocked"}
          />

          <AccountAccessControl account={account} />
        </Group>
        {account.blocked_at ? <BlockedNote account={account} /> : null}
      </Stack>

      <FormSection title="Secure this account">
        <SecureAccountPanel account={account} />
      </FormSection>

      <FormSection title="Profile">
        <AccountProfileForm account={account} />
      </FormSection>

      <FormSection title="Sessions">
        <AccountSessionsPanel accountId={id} />
      </FormSection>

      <FormSection title="Activity">
        <DataTableShell<AuthEvent>
          columns={ACCOUNT_EVENT_COLUMNS}
          dataKey="rows"
          defaultPageSize={DEFAULT_PAGE_SIZE}
          disableActions
          enableServerQuery
          hideToolbar
          moduleInfo={{ name: "account-events", label: "Activity" }}
          paginationKey="meta"
          queryGetFn={async (queryParams) => {
            const { rows, total } = await api.listAccountEvents(
              id,
              queryParams?.page ?? 1,
              queryParams?.pageSize ?? DEFAULT_PAGE_SIZE,
            );
            return { rows, meta: { total } };
          }}
          // Flat string tuple, not `.list({ id })` — `DataTableShellProps.queryKey`
          // is `string | readonly string[]`. Same fix as `customers`' activity
          // table and `catalogue/stock`'s ledger.
          queryKey={[...accountEventKeys.lists(), id]}
        />
      </FormSection>
    </Stack>
  );
}

function NotFoundNote({ onRetry }: { onRetry: () => void }) {
  return (
    <Stack align="flex-start" gap="sm">
      <Text fw={600} fz="h4">
        That account could not be opened
      </Text>
      <Text c="dimmed" size="sm">
        {ACCOUNT_NOT_FOUND_NOTE}
      </Text>
      <Group gap="xs">
        <Button onClick={onRetry} size="xs" variant="default">
          Try again
        </Button>
        <Button component={Link} href="/accounts" size="xs" variant="subtle">
          Back to accounts
        </Button>
      </Group>
    </Stack>
  );
}

function AccountSkeleton() {
  return (
    <Stack gap="md">
      <Skeleton height={28} radius="sm" width={280} />
      <Skeleton height={16} radius="sm" width={180} />
      <Skeleton height={120} radius="sm" />
      <Skeleton height={160} radius="sm" />
      <Skeleton height={200} radius="sm" />
    </Stack>
  );
}

export default ModuleAccountView;
