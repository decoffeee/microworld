"use client";

import { Box, Divider, Group, Paper, Stack, Text } from "@peppermint/ui";
import {
  IdentificationCardIcon,
  LockSimpleIcon,
  UsersIcon,
  UserCircleIcon,
} from "@peppermint/ui/icons";

import type { IdentityNoticeProps } from "./identity-notice.types";

/**
 * Who the complainant is, read at the moment it changes what you type.
 *
 * **The question:** may anything identifying go into this message?
 *
 * It sits directly above "Mark ready" on purpose. A referral is composed by
 * hand, in free text, and the one irreversible mistake available on this screen
 * is naming a complainant who was promised they would not be named. Putting
 * that fact at the top of the page would have meant reading it before writing
 * anything and forgetting it by the time the message was finished.
 *
 * Branches on `mode` rather than `isRedacted` — unusually, and deliberately.
 * Everywhere else in the app the question is "am I allowed to see this", which
 * `isRedacted` answers. Here the question is "what did we promise", and
 * anonymous and confidential are two different promises that both read as
 * redacted. See the module doc.
 *
 * Output contract: pure presentation over data the tab already has. Loading,
 * error and permission all belong to the page. N/A here.
 */
export function IdentityNotice({ identity }: IdentityNoticeProps) {
  const notice = NOTICES[identity.mode];

  return (
    <Stack gap="sm">
      {/* The same heading shape the evidence section uses — both are steps in
          writing the handoff, so both read as sections of this card rather
          than as panels sitting on it. The body keeps its tint: this one is
          the check that costs the most to get wrong. */}
      <Divider
        label={
          <Group c="dimmed" gap={6} wrap="nowrap">
            <UsersIcon aria-hidden size={13} />
            <Text fw={600} fz="xs" tt="uppercase">
              Complainant
            </Text>
          </Group>
        }
        labelPosition="left"
      />

      <Paper
        p="sm"
        radius="sm"
        withBorder
        style={{
          borderLeft: `3px solid var(--mantine-color-${notice.color}-filled)`,
          backgroundColor: `var(--mantine-color-${notice.color}-light)`,
        }}
      >
        <Group align="flex-start" gap={8} wrap="nowrap">
          <Box aria-hidden c={notice.color} mt={1}>
            {notice.icon}
          </Box>
          <Box>
            <Text c={notice.color} fw={600} fz="xs" tt="uppercase">
              {notice.label}
            </Text>
            <Text mt={2} size="sm">
              {notice.body}
            </Text>
          </Box>
        </Group>
      </Paper>
    </Stack>
  );
}

const NOTICES = {
  anonymous: {
    label: "anonymous",
    color: "gray",
    icon: <UserCircleIcon size={15} weight="fill" />,
    body: "No personal details were ever recorded, so there is nothing identifying to leave out. Describe the matter, not the caller.",
  },
  confidential: {
    label: "confidential",
    color: "orange",
    icon: <LockSimpleIcon size={15} weight="fill" />,
    body: "Their details are redacted on every read, administrators included. Put nothing identifying in the subject or the message — naming them here would undo that promise in a message this office cannot recall.",
  },
  identified: {
    label: "identified",
    color: "blue",
    icon: <IdentificationCardIcon size={15} weight="fill" />,
    body: "Their details are on file and visible to staff. Include only what the receiving body needs in order to act.",
  },
} as const;
