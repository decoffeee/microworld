"use client";

import { useState } from "react";
import {
  Badge,
  Divider,
  Group,
  Menu,
  Stack,
  Text,
  Tooltip,
  UnstyledButton,
} from "@mantine/core";

import {
  BuildingsIcon,
  CheckIcon,
  CopySimpleIcon,
  GlobeSimpleIcon,
  LockSimpleIcon,
  UsersIcon,
  type Icon,
} from "../../icons/index.js";
import type { AccessLevel, AccessMenuProps } from "./AccessMenu.types.js";

/**
 * PROVISIONAL. This renders and changes the access *level* and lists who
 * already has access; it does not yet grant, revoke, or invite. The real
 * surface — account/role pickers, per-grant levels, an audit trail — is a
 * separate feature. The prop shape is the part meant to survive that work, so
 * `DataTableShell` can carry `moduleAccess` today without being rewritten later.
 */

interface LevelMeta {
  label: string;
  hint: string;
  icon: Icon;
}

/** Words first, then icon — an access level is a fact and must never read as color alone. */
const LEVELS: Record<AccessLevel, LevelMeta> = {
  private: {
    label: "Private",
    hint: "Only you",
    icon: LockSimpleIcon,
  },
  restricted: {
    label: "Restricted",
    hint: "Named people and roles",
    icon: UsersIcon,
  },
  organization: {
    label: "Organization",
    hint: "Everyone in the organization",
    icon: BuildingsIcon,
  },
  public: {
    label: "Public",
    hint: "Anyone with the link",
    icon: GlobeSimpleIcon,
  },
};

const LEVEL_ORDER: AccessLevel[] = [
  "private",
  "restricted",
  "organization",
  "public",
];

export function AccessMenu({ data, onChange, shareUrl }: AccessMenuProps) {
  const [copied, setCopied] = useState(false);

  const current = LEVELS[data.level];
  const CurrentIcon = current.icon;
  const readOnly = !onChange;

  const accounts = data.accounts ?? [];
  const roles = data.roles ?? [];
  const grantCount = accounts.length + roles.length;

  const handleCopy = async () => {
    if (!shareUrl) return;
    await navigator.clipboard.writeText(shareUrl);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2000);
  };

  return (
    <Menu position="bottom-end" shadow="md" width={260} withinPortal>
      <Menu.Target>
        <Tooltip
          label={readOnly ? "Access (view only)" : "Change access"}
          position="bottom"
          withArrow
        >
          <UnstyledButton aria-label={`Access: ${current.label}`}>
            <Badge
              color="gray"
              leftSection={<CurrentIcon aria-hidden size={11} />}
              size="sm"
              variant="light"
            >
              {current.label}
            </Badge>
          </UnstyledButton>
        </Tooltip>
      </Menu.Target>

      <Menu.Dropdown>
        <Menu.Label>Who can access this</Menu.Label>
        {LEVEL_ORDER.map((level) => {
          const meta = LEVELS[level];
          const LevelIcon = meta.icon;
          const isCurrent = level === data.level;

          return (
            <Menu.Item
              key={level}
              disabled={readOnly && !isCurrent}
              leftSection={<LevelIcon aria-hidden size={14} />}
              rightSection={
                isCurrent ? <CheckIcon aria-label="Current" size={12} /> : null
              }
              onClick={readOnly ? undefined : () => onChange({ level })}
            >
              <Stack gap={0}>
                <Text size="xs">{meta.label}</Text>
                <Text c="dimmed" size="xs">
                  {meta.hint}
                </Text>
              </Stack>
            </Menu.Item>
          );
        })}

        {grantCount > 0 && (
          <>
            <Divider my={4} />
            <Menu.Label>
              {grantCount} additional {grantCount === 1 ? "grant" : "grants"}
            </Menu.Label>
            {roles.map((role) => (
              <Menu.Item
                key={`role-${role.id}`}
                component="div"
                leftSection={<UsersIcon aria-hidden size={14} />}
              >
                <Text size="xs">{role.name}</Text>
              </Menu.Item>
            ))}
            {accounts.map((account) => (
              <Menu.Item
                key={`account-${account.id}`}
                component="div"
                leftSection={<LockSimpleIcon aria-hidden size={14} />}
              >
                <Group gap={6} wrap="nowrap">
                  <Text size="xs" truncate>
                    {account.name}
                  </Text>
                  {account.email && (
                    <Text c="dimmed" size="xs" truncate>
                      {account.email}
                    </Text>
                  )}
                </Group>
              </Menu.Item>
            ))}
          </>
        )}

        {shareUrl && (
          <>
            <Divider my={4} />
            <Menu.Item
              closeMenuOnClick={false}
              leftSection={<CopySimpleIcon aria-hidden size={14} />}
              onClick={handleCopy}
            >
              <Text size="xs">{copied ? "Link copied" : "Copy link"}</Text>
            </Menu.Item>
          </>
        )}
      </Menu.Dropdown>
    </Menu>
  );
}
