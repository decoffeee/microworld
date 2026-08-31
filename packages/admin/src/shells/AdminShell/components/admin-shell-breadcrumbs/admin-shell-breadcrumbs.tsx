"use client";

import { Box, Group, Menu, Text, UnstyledButton } from "@peppermint/ui";
import { CaretDownIcon } from "@peppermint/ui/icons";

import type {
  AdminShellBreadcrumb,
  AdminShellLinkComponent,
} from "../../AdminShell.types.js";
import type { AdminShellBreadcrumbsProps } from "./admin-shell-breadcrumbs.types.js";

/**
 * The trail in the header.
 *
 * The header answers "where am I", which is the level between the navbar's
 * "what can I do" and the page's "what is this". Crumbs carry the object's own
 * name and mark rather than the route segment, because that is what the
 * operator holds in their head.
 *
 * A crumb with a `menu` is a switcher: somewhere to jump sideways to a sibling
 * without walking back up the tree first.
 */
export function AdminShellBreadcrumbs({
  breadcrumbs,
  linkComponent,
}: AdminShellBreadcrumbsProps) {
  return (
    <Group
      aria-label="Breadcrumb"
      component="nav"
      fz="xs"
      gap={6}
      miw={0}
      wrap="nowrap"
    >
      {breadcrumbs.map((crumb, index) => (
        <Group key={crumb.key} gap={6} miw={0} wrap="nowrap">
          {index > 0 && (
            <Text aria-hidden c="dimmed" size="xs">
              /
            </Text>
          )}
          <Crumb
            crumb={crumb}
            isLast={index === breadcrumbs.length - 1}
            linkComponent={linkComponent}
          />
        </Group>
      ))}
    </Group>
  );
}

interface CrumbProps {
  crumb: AdminShellBreadcrumb;
  isLast: boolean;
  linkComponent: AdminShellLinkComponent;
}

function Crumb({ crumb, isLast, linkComponent }: CrumbProps) {
  // See admin-shell-nav.tsx: `renderRoot` sidesteps Mantine's polymorphic
  // inference, which cannot resolve a variable `ElementType`.
  const LinkComponent = linkComponent;

  const body = (
    <Group gap={4} miw={0} wrap="nowrap">
      {crumb.icon && (
        <Box c="dimmed" style={{ display: "flex" }}>
          {crumb.icon}
        </Box>
      )}
      <Text
        c={isLast ? undefined : "dimmed"}
        fw={isLast ? 600 : 400}
        size="xs"
        truncate
      >
        {crumb.label}
      </Text>
      {crumb.menu?.length && (
        <Box c="dimmed" style={{ display: "flex" }}>
          <CaretDownIcon size={10} />
        </Box>
      )}
    </Group>
  );

  if (crumb.menu?.length) {
    return (
      <Menu position="bottom-start" shadow="md" width={200} withinPortal>
        <Menu.Target>
          <UnstyledButton aria-label={`${crumb.label} — switch`} c="inherit">
            {body}
          </UnstyledButton>
        </Menu.Target>
        <Menu.Dropdown>
          {crumb.menu.map((item) => (
            <Menu.Item
              key={item.key}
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
          ))}
        </Menu.Dropdown>
      </Menu>
    );
  }

  // The current page is a fact, not a destination — it never links to itself.
  if (crumb.href && !isLast) {
    // The link component is whatever the app passed — `next/link` renders a
    // bare `<a>`, which the browser paints blue and underlines. A crumb is
    // chrome: it takes its colour from the trail, and the trail is the
    // affordance. Hover restores the underline as the hit cue.
    return (
      <LinkComponent
        href={crumb.href}
        style={{ color: "inherit", textDecoration: "none", minWidth: 0 }}
      >
        {body}
      </LinkComponent>
    );
  }

  return <Box aria-current={isLast ? "page" : undefined}>{body}</Box>;
}
