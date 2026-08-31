"use client";

import Link from "next/link";

import { StatusBadge } from "@peppermint/admin";
import { Anchor, Group, Stack, Text } from "@peppermint/ui";
import { ArrowLeftIcon } from "@peppermint/ui/icons";

import { GROUP_STATUS_TONES } from "../../group-detail.constants";
import type { GroupStatus } from "../../group-detail.types";

import type { GroupHeaderProps } from "./group-header.types";

/**
 * The breadcrumb and the group's own identity line.
 *
 * **The question:** which group is this, and in one glance, is it still
 * taking new complaints?
 *
 * `linkedCount` is read live from the current memberships, never a stored
 * counter — so the moment the last one is unlinked, this line says so, and
 * the group's own `status` (never demoted by an unlink) says something
 * different right next to it. That gap is intentional, not a bug — see
 * `unlinkMembershipFixture`.
 *
 * Output states: purely presentational, no fetch of its own — every state
 * that applies belongs to the parent (`group-detail.tsx`).
 */
export function GroupHeader({
  title,
  code,
  status,
  linkedCount,
}: GroupHeaderProps) {
  return (
    <Stack gap="sm">
      <Anchor
        component={Link}
        fw={500}
        fz="xs"
        href="/queues/candidates"
        style={{ display: "inline-flex", alignItems: "center", gap: 4 }}
      >
        <ArrowLeftIcon aria-hidden size={12} />
        Candidates
      </Anchor>

      <Stack gap={2}>
        <Text fw={700} fz={18}>
          {title}
        </Text>
        <Group gap={6}>
          <Text c="dimmed" ff="monospace" fz={12}>
            {code}
          </Text>
          <StatusBadge<GroupStatus>
            size="xs"
            tones={GROUP_STATUS_TONES}
            value={status}
          />
          <Text c="dimmed" fz={12}>
            · {linkedCount} {linkedCount === 1 ? "complaint" : "complaints"}{" "}
            linked
          </Text>
        </Group>
      </Stack>
    </Stack>
  );
}
