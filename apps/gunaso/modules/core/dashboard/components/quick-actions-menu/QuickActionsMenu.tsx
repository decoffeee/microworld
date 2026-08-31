"use client";

import Link from "next/link";
import { Button, Menu, Text } from "@peppermint/ui";
import {
  ArrowBendUpRightIcon,
  BellIcon,
  CaretDownIcon,
  ChatCircleTextIcon,
  CopySimpleIcon,
  FilePlusIcon,
  LightningIcon,
  MagnifyingGlassIcon,
  ShieldCheckIcon,
  TagIcon,
} from "@peppermint/ui/icons";

import { formatCount, toneColor } from "../../dashboard.utils";

import type {
  QuickActionQueue,
  QuickActionsMenuProps,
} from "./QuickActionsMenu.types";

const ICON_SIZE = 14;

/**
 * The six queues, in the order an intake office works them: classify what came
 * in, resolve the duplicates, deal with the handoffs that failed, then the
 * notifications — and finally the two an administrator owns, which staff read
 * but cannot clear.
 *
 * Each icon is the one the sidebar already uses for that queue — the same
 * concept must not wear two glyphs (DESIGN.md §1.8).
 */
const QUEUES: QuickActionQueue[] = [
  {
    key: "unclassified",
    label: "Classify unclassified",
    href: "/queues/unclassified",
    icon: <TagIcon size={ICON_SIZE} />,
    tone: "warning",
  },
  {
    key: "duplicateCandidates",
    label: "Review duplicates",
    href: "/queues/candidates",
    icon: <CopySimpleIcon size={ICON_SIZE} />,
    tone: "neutral",
  },
  {
    key: "forwardingFailed",
    label: "Handoffs that failed",
    href: "/queues/forwarding",
    icon: <ArrowBendUpRightIcon size={ICON_SIZE} />,
    tone: "critical",
  },
  {
    key: "notificationsQueued",
    label: "Notifications queued",
    href: "/queues/notifications",
    icon: <BellIcon size={ICON_SIZE} />,
    tone: "neutral",
  },
  // The last two have no nav row, because neither is work this operator can
  // clear — an administrator decides both. This menu is the only way to reach
  // them, which is why they are here rather than in the rail alone.
  {
    key: "supplements",
    label: "Read waiting supplements",
    href: "/queues/supplements",
    icon: <ChatCircleTextIcon size={ICON_SIZE} />,
    tone: "neutral",
  },
  {
    key: "filesAwaitingInspection",
    label: "Files awaiting inspection",
    href: "/queues/scanning",
    icon: <ShieldCheckIcon size={ICON_SIZE} />,
    tone: "neutral",
  },
];

/**
 * Every action the page offers, behind one control in the header.
 *
 * The whole page is a read — nothing here mutates anything, every item is a jump
 * — so collapsing the actions into a single labelled control costs the operator
 * one click and buys back the room the figures need. It sits beside the range
 * tabs because that row is already where the page's controls live, and a control
 * an expert reaches for daily should be in the same place every time (§1.8).
 *
 * Counts ride along on the items so the deepest queue is pickable without
 * closing the menu again. They are plain right-aligned figures, never badges: a
 * badge inside a menu item is the state/action blur that produces the worst
 * class of admin error (§1.9). The same numbers appear as facts on the rail's
 * "Waiting on you" card — menu to act, card to read.
 */
export function QuickActionsMenu({
  queues,
  loading = false,
}: QuickActionsMenuProps) {
  return (
    <Menu position="bottom-end" shadow="md" width={260} withinPortal>
      <Menu.Target>
        <Button
          leftSection={<LightningIcon size={ICON_SIZE} />}
          rightSection={<CaretDownIcon size={12} />}
          size="compact-sm"
          variant="default"
        >
          Quick actions
        </Button>
      </Menu.Target>

      <Menu.Dropdown>
        <Menu.Item
          component={Link}
          href="/registry"
          leftSection={<FilePlusIcon size={ICON_SIZE} />}
        >
          Register a grievance
        </Menu.Item>

        <Menu.Divider />
        <Menu.Label>Queues</Menu.Label>

        {QUEUES.map((queue) => (
          <Menu.Item
            component={Link}
            href={queue.href}
            key={queue.key}
            leftSection={queue.icon}
            rightSection={
              <Text
                c={loading || !queues ? "dimmed" : toneColor(queue.tone)}
                fw={600}
                size="xs"
              >
                {queues ? formatCount(queues[queue.key]) : "—"}
              </Text>
            }
          >
            {queue.label}
          </Menu.Item>
        ))}

        <Menu.Divider />

        <Menu.Item
          component={Link}
          href="/search"
          leftSection={<MagnifyingGlassIcon size={ICON_SIZE} />}
        >
          Search grievances
        </Menu.Item>
      </Menu.Dropdown>
    </Menu>
  );
}
