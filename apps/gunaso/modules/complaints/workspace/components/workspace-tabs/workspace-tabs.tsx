"use client";

import Link from "next/link";

import { Group, Tabs, Text } from "@peppermint/ui";

import { tabHref, WORKSPACE_TABS } from "../../workspace.constants";
import type { WorkspaceTab } from "../../workspace.types";
import type { WorkspaceTabsProps } from "./workspace-tabs.types";
import classes from "./workspace-tabs.module.css";

/**
 * Work out which tab a path is on.
 *
 * Reads the segment after the id rather than matching whole paths, so a deeper
 * route (`…/communications/new`) still lights its parent tab instead of leaving
 * the bar blank while the operator is plainly inside Communications.
 */
function activeTab(pathname: string, complaintId: string): WorkspaceTab {
  const rest = pathname.split(`/complaints/${complaintId}`)[1] ?? "";
  const segment = rest.split("/").filter(Boolean)[0];

  const match = WORKSPACE_TABS.find((tab) => tab.value === segment);
  return match?.value ?? "overview";
}

/**
 * The seven-tab spine.
 *
 * **The question:** which angle on this complaint am I reading?
 *
 * Every tab is a real route, so each is linkable, bookmarkable, and survives a
 * reload — a complaint's classification screen is something an operator sends to
 * a colleague, not a client-side state they cannot address.
 *
 * The active tab is derived from the pathname, never held in state. Two sources
 * of truth for "where am I" is how a tab bar ends up highlighting the wrong tab
 * after a back button.
 *
 * Only Attachments carries a count. The wireframe puts one there and nowhere
 * else, and it earns it: it is the only tab whose contents the operator needs to
 * know the size of before deciding to open it. Counts on all seven would make
 * none of them mean anything.
 */
export function WorkspaceTabs({
  complaintId,
  attachmentCount,
  pathname,
}: WorkspaceTabsProps) {
  const active = activeTab(pathname, complaintId);

  return (
    <Tabs classNames={{ tab: classes.tab }} value={active} variant="outline">
      <Tabs.List>
        {WORKSPACE_TABS.map((tab) => (
          <Tabs.Tab
            key={tab.value}
            // `renderRoot` rather than `component={Link}`: Mantine's polymorphic
            // inference does not carry `href` through on Tabs.Tab, and the shell
            // hits the same wall in admin-shell-nav.tsx.
            renderRoot={(props) => (
              <Link {...props} href={tabHref(complaintId, tab.value)} />
            )}
            value={tab.value}
          >
            <Group gap={6} wrap="nowrap">
              {tab.label}
              {tab.value === "attachments" && attachmentCount > 0 ? (
                <Text c="dimmed" fz={11}>
                  ({attachmentCount})
                </Text>
              ) : null}
            </Group>
          </Tabs.Tab>
        ))}
      </Tabs.List>
    </Tabs>
  );
}
