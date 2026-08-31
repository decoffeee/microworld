"use client";

import { Burger, Group, Text } from "@peppermint/ui";

import { AdminShellBreadcrumbs } from "../admin-shell-breadcrumbs/index.js";
import type { AdminShellHeaderProps } from "./admin-shell-header.types.js";

/**
 * The header row: brand on the left, controls on the right.
 *
 * Only the mobile `Burger` lives here. The desktop rail toggle sits in the
 * navbar's brand row instead, beside the thing it collapses — a control that
 * resizes the sidebar belongs on the sidebar, not across the page from it.
 */
export function AdminShellHeader({
  burgerRef,
  header,
  breadcrumbs,
  linkComponent,
  mobileOpen,
  onToggleMobile,
}: AdminShellHeaderProps) {
  return (
    <Group gap="xs" h="100%" justify="space-between" px="md" wrap="nowrap">
      <Group gap="xs" miw={0} wrap="nowrap">
        <Burger
          ref={burgerRef}
          aria-label={mobileOpen ? "Close navigation" : "Open navigation"}
          hiddenFrom="sm"
          opened={mobileOpen}
          size="sm"
          onClick={onToggleMobile}
        />
        {header?.logo}
        {/* The trail wins over the title: it says where you are, which is the
            header's job, where a title only repeats what the page already says
            in its own H1. The title yields its width before the controls
            truncate — it is the lowest-priority thing in the row. */}
        {breadcrumbs?.length ? (
          <AdminShellBreadcrumbs
            breadcrumbs={breadcrumbs}
            linkComponent={linkComponent}
          />
        ) : (
          header?.title && (
            <Text fw={600} miw={0} size="xs" truncate>
              {header.title}
            </Text>
          )
        )}
      </Group>

      <Group gap="xs" wrap="nowrap">
        {header?.actions}
      </Group>
    </Group>
  );
}
