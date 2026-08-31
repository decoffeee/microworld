"use client";

import {
  ActionIcon,
  Avatar,
  Box,
  Group,
  Menu,
  Stack,
  Text,
  Tooltip,
  UnstyledButton,
} from "@peppermint/ui";
import { ArrowsLeftRightIcon, SignInIcon } from "@peppermint/ui/icons";

import { getUserInitials } from "../../AdminShell.utils.js";
import type { AdminShellAccount } from "../../AdminShell.types.js";
import type {
  AdminShellAccountMenuProps,
  AdminShellAccountSwitcherProps,
} from "./admin-shell-account-switcher.types.js";

/**
 * How many accounts get a chip of their own before the rest are left to the
 * menu. Three is what fits beside the label at the navbar's width — intrinsic
 * to the shape of the row, like the navbar widths, not spacing.
 */
const MAX_INLINE_ACCOUNTS = 3;
const CHIP_SIZE = 22;

/**
 * The quick account switch, directly above the identity block.
 *
 * The switch **button** is always the row's anchor and is what the operator
 * looks for: one control, in one place, whether or not this deployment knows
 * about other accounts. A portal holding one session at a time still needs it —
 * there, "switch" means sign in as somebody else, which is `onAddAccount`.
 *
 * `accounts` adds faces in front of it. Switching is frequent for anyone
 * holding two, and inside a dropdown the common case costs two clicks and a
 * read of a list; a chip costs one click on a face you recognise. Three fit
 * beside the label — a row that wraps to a second line of faces stops reading
 * as a row of faces — and the button's menu carries the full list regardless,
 * so nothing is reachable only by chip.
 *
 * The chips are neutral on purpose: the identity avatar below is filled with
 * brand colour, and the whole point of the row is that the account you are *in*
 * is distinguishable at a glance from the accounts you could move to.
 *
 * On the rail the label and chips go and the button stays. A switcher you have
 * to expand the navbar to find is one nobody uses.
 */
export function AdminShellAccountSwitcher({
  accounts,
  addAccountLabel = "Use another account",
  collapsed,
  label,
  onAddAccount,
  onSwitchAccount,
}: AdminShellAccountSwitcherProps) {
  // Nothing to switch to and no way to add one — the row would be a control
  // that cannot act, which is worse than no control.
  if (!accounts.length && !onAddAccount) return null;

  const menu = (
    <AccountMenu
      accounts={accounts}
      addAccountLabel={addAccountLabel}
      position={collapsed ? "right-end" : "top-end"}
      onAddAccount={onAddAccount}
      onSwitchAccount={onSwitchAccount}
    >
      <Tooltip
        label="Switch account"
        position={collapsed ? "right" : "top"}
        withArrow
      >
        <ActionIcon
          aria-label="Switch account"
          color="gray"
          size={collapsed ? "md" : "sm"}
          variant="subtle"
        >
          <ArrowsLeftRightIcon size={16} />
        </ActionIcon>
      </Tooltip>
    </AccountMenu>
  );

  if (collapsed) {
    return (
      <Group justify="center" pt="xs" px="xs">
        {menu}
      </Group>
    );
  }

  return (
    <Group gap="xs" pt="xs" px="sm" wrap="nowrap">
      <Text c="dimmed" size="xs" truncate>
        {label ?? (accounts.length ? "Switch to" : "Switch account")}
      </Text>
      <Group gap={6} ml="auto" wrap="nowrap">
        {accounts.slice(0, MAX_INLINE_ACCOUNTS).map((account) => (
          <AccountChip
            key={account.id}
            account={account}
            onSwitchAccount={onSwitchAccount}
          />
        ))}
        {menu}
      </Group>
    </Group>
  );
}

interface AccountChipProps {
  account: AdminShellAccount;
  onSwitchAccount?: (accountId: string) => void;
}

/** One account, as a face you can click. */
function AccountChip({ account, onSwitchAccount }: AccountChipProps) {
  const avatar = (
    <Avatar
      alt=""
      color="gray"
      radius="xl"
      size={CHIP_SIZE}
      src={account.avatarUrl ?? null}
    >
      <Text fw={600} size="xs">
        {getUserInitials(account.name)}
      </Text>
    </Avatar>
  );

  // A chip carries no text of its own, so the tooltip is the only place the
  // account is named — it says who, not just that something is clickable.
  const description = account.email
    ? `${account.name} · ${account.email}`
    : account.name;

  if (account.disabled || !onSwitchAccount) {
    return (
      <Tooltip
        label={account.disabledReason ?? description}
        position="top"
        withArrow
      >
        <Box style={{ display: "flex", opacity: 0.45 }}>{avatar}</Box>
      </Tooltip>
    );
  }

  return (
    <Tooltip label={description} position="top" withArrow>
      <UnstyledButton
        aria-label={`Switch to ${account.name}`}
        style={{ borderRadius: "var(--mantine-radius-xl)", display: "flex" }}
        onClick={() => onSwitchAccount(account.id)}
      >
        {avatar}
      </UnstyledButton>
    </Tooltip>
  );
}

/** The full list behind the switch button — every account, then the way out. */
function AccountMenu({
  accounts,
  addAccountLabel,
  children,
  position,
  onAddAccount,
  onSwitchAccount,
}: AdminShellAccountMenuProps) {
  return (
    <Menu position={position} radius="md" shadow="md" width={240} withinPortal>
      <Menu.Target>{children}</Menu.Target>
      <Menu.Dropdown>
        {accounts.length > 0 && (
          <>
            <Menu.Label>Switch account</Menu.Label>
            {accounts.map((account) => (
              <AccountMenuItem
                key={account.id}
                account={account}
                onSwitchAccount={onSwitchAccount}
              />
            ))}
          </>
        )}

        {/* Signing in as somebody else ends the session you are in. It sits
            under a rule, below the accounts that merely switch. */}
        {onAddAccount && (
          <>
            {accounts.length > 0 && <Menu.Divider />}
            <Menu.Item
              leftSection={<SignInIcon size={14} />}
              onClick={onAddAccount}
            >
              {addAccountLabel}
            </Menu.Item>
          </>
        )}
      </Menu.Dropdown>
    </Menu>
  );
}

/** A named row: the face alone is not enough once there is room for the name. */
function AccountMenuItem({ account, onSwitchAccount }: AccountChipProps) {
  const element = (
    <Menu.Item
      disabled={account.disabled || !onSwitchAccount}
      leftSection={
        <Avatar
          alt=""
          color="gray"
          radius="xl"
          size={CHIP_SIZE}
          src={account.avatarUrl ?? null}
        >
          <Text fw={600} size="xs">
            {getUserInitials(account.name)}
          </Text>
        </Avatar>
      }
      onClick={() => onSwitchAccount?.(account.id)}
    >
      <Stack gap={0} miw={0}>
        <Text fw={600} size="xs" truncate>
          {account.name}
        </Text>
        {account.email && (
          <Text c="dimmed" size="xs" truncate>
            {account.email}
          </Text>
        )}
      </Stack>
    </Menu.Item>
  );

  // Mantine strips pointer events from a disabled item, so the tooltip hangs
  // off a wrapper that still receives them — same as the user menu's entries.
  if (account.disabled && account.disabledReason) {
    return (
      <Tooltip label={account.disabledReason} position="right" withArrow>
        <Box>{element}</Box>
      </Tooltip>
    );
  }

  return element;
}
