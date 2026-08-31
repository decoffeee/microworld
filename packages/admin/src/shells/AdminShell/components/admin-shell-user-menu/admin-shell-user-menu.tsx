"use client";

import {
  Avatar,
  Box,
  Group,
  Menu,
  Stack,
  Text,
  Tooltip,
  UnstyledButton,
  useMantineTheme,
} from "@peppermint/ui";
import { CaretUpDownIcon } from "@peppermint/ui/icons";

import { AdminShellAccountSwitcher } from "../admin-shell-account-switcher/index.js";
import { AdminShellColorSchemeToggle } from "../admin-shell-color-scheme-toggle/index.js";
import { getUserInitials } from "../../AdminShell.utils.js";
import type {
  AdminShellLinkComponent,
  AdminShellUserMenuItem,
} from "../../AdminShell.types.js";
import type { AdminShellUserMenuProps } from "./admin-shell-user-menu.types.js";

/**
 * The identity block at the foot of the navbar, with the account switcher above
 * it.
 *
 * With no `menu` entries it renders as static text, not a button — a control
 * that looks pressable but does nothing is worse than no control at all. With
 * entries it becomes a `Menu` trigger, and destructive entries are pushed
 * below a divider so sign-out is never adjacent to a routine link.
 *
 * The avatar is *filled* with the theme's primary colour. It is the only place
 * in the chrome besides the brand mark where colour means *identity* rather
 * than status, and at the foot of a neutral navbar a solid disc is what makes
 * "who am I signed in as" answerable without reading. The switcher's chips
 * above it stay grey and tinted, so the account you are in is the only filled
 * mark in the row.
 *
 * No rule separates the block from the nav above it. The navbar foot is one
 * region — switcher, identity, footer — and a line across it read as the start
 * of another.
 */
export function AdminShellUserMenu({
  user,
  collapsed,
  linkComponent,
}: AdminShellUserMenuProps) {
  const theme = useMantineTheme();
  const avatarColor = user.avatarColor ?? theme.primaryColor;

  const switcher = (
    <AdminShellAccountSwitcher
      accounts={user.accounts ?? []}
      addAccountLabel={user.addAccountLabel ?? "Use another account"}
      collapsed={collapsed}
      label={user.switchAccountLabel}
      onAddAccount={user.onAddAccount}
      onSwitchAccount={user.onSwitchAccount}
    />
  );

  const identity = (
    <Group gap="sm" justify={collapsed ? "center" : undefined} wrap="nowrap">
      <Avatar
        alt=""
        color={avatarColor}
        radius="xl"
        size="sm"
        src={user.avatarUrl ?? null}
        variant="filled"
      >
        {getUserInitials(user.name)}
      </Avatar>
      {!collapsed && (
        <>
          <Stack gap={0} miw={0}>
            <Text fw={600} size="xs" truncate>
              {user.name}
            </Text>
            {user.email && (
              <Text c="dimmed" size="xs" truncate>
                {user.email}
              </Text>
            )}
          </Stack>
          <Box c="dimmed" ml="auto" style={{ display: "flex" }}>
            <CaretUpDownIcon size={14} />
          </Box>
        </>
      )}
    </Group>
  );

  // No menu — identity is a fact, not a lever, so it renders as neither a
  // button nor a menu target.
  if (!user.menu?.length) {
    return (
      <>
        {switcher}
        <Box p="sm">{identity}</Box>
      </>
    );
  }

  const safeItems = user.menu.filter((item) => !item.destructive);
  const destructiveItems = user.menu.filter((item) => item.destructive);
  const showColorSchemeToggle = user.showColorSchemeToggle ?? true;

  const trigger = (
    <UnstyledButton
      aria-label={`Account menu for ${user.name}`}
      c="inherit"
      p="sm"
      w="100%"
    >
      {identity}
    </UnstyledButton>
  );

  return (
    <>
      {switcher}
      <Menu
        position="top-start"
        radius="md"
        shadow="md"
        width={260}
        withinPortal
      >
        <Menu.Target>
          {collapsed ? (
            <Tooltip label={user.name} position="right" withArrow>
              {trigger}
            </Tooltip>
          ) : (
            trigger
          )}
        </Menu.Target>
        <Menu.Dropdown>
          {/* The identity header repeats what the navbar row already shows,
              and should: the dropdown may open over the page with the row
              behind it, and an account menu that does not name the account is
              how the wrong session gets signed out of. */}
          <Group gap="sm" px="sm" py="xs" wrap="nowrap">
            <Avatar
              alt=""
              color={avatarColor}
              radius="xl"
              size="md"
              src={user.avatarUrl ?? null}
              variant="filled"
            >
              {getUserInitials(user.name)}
            </Avatar>
            <Stack gap={0} miw={0}>
              <Group gap="xs" wrap="nowrap">
                <Text fw={600} size="sm" truncate>
                  {user.name}
                </Text>
                {user.badge}
              </Group>
              {user.email && (
                <Text c="dimmed" size="xs" truncate>
                  {user.email}
                </Text>
              )}
            </Stack>
          </Group>

          <Menu.Divider />

          {/* Dark mode is fenced on both sides: it is a setting that takes
              effect where you stand, and the rows under it navigate away. Two
              different kinds of thing should not share one band. */}
          {showColorSchemeToggle && (
            <>
              <AdminShellColorSchemeToggle />
              <Menu.Divider />
            </>
          )}

          {safeItems.map((item) => (
            <UserMenuItem
              key={item.key}
              item={item}
              linkComponent={linkComponent}
            />
          ))}
          {destructiveItems.length > 0 && <Menu.Divider />}
          {destructiveItems.map((item) => (
            <UserMenuItem
              key={item.key}
              item={item}
              linkComponent={linkComponent}
            />
          ))}

          {/* Facts about the product, not actions. Quiet, and last. */}
          {user.menuFooter && (
            <>
              <Menu.Divider />
              <Text c="dimmed" px="sm" py={6} size="xs">
                {user.menuFooter}
              </Text>
            </>
          )}
        </Menu.Dropdown>
      </Menu>
    </>
  );
}

interface UserMenuItemProps {
  item: AdminShellUserMenuItem;
  linkComponent: AdminShellLinkComponent;
}

function UserMenuItem({ item, linkComponent }: UserMenuItemProps) {
  // See the note in admin-shell-nav.tsx: `renderRoot` avoids Mantine's
  // polymorphic inference, which cannot resolve a variable `ElementType`.
  const LinkComponent = linkComponent;

  const element = (
    <Menu.Item
      color={item.destructive ? "red" : undefined}
      disabled={item.disabled}
      leftSection={item.icon}
      renderRoot={
        item.href
          ? (props) => <LinkComponent {...props} href={item.href} />
          : undefined
      }
      onClick={item.onClick}
    >
      {item.label}
    </Menu.Item>
  );

  // A disabled entry states why. Mantine strips pointer events from a disabled
  // item, so the tooltip hangs off a wrapper that still receives them.
  if (item.disabled && item.disabledReason) {
    return (
      <Tooltip label={item.disabledReason} position="right" withArrow>
        <Box>{element}</Box>
      </Tooltip>
    );
  }

  return element;
}
