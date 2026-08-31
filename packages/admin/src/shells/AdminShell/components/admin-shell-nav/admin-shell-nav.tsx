"use client";

import {
  ActionIcon,
  Box,
  Divider,
  Group,
  NavLink,
  Stack,
  Text,
  Tooltip,
  VisuallyHidden,
} from "@peppermint/ui";
import { PlusIcon } from "@peppermint/ui/icons";

import { isNavItemActive } from "../../AdminShell.utils.js";
import type {
  AdminShellLinkComponent,
  AdminShellNavSection,
} from "../../AdminShell.types.js";
import type {
  AdminShellNavEntryProps,
  AdminShellNavProps,
} from "./admin-shell-nav.types.js";

// Active state is a neutral surface plus an indicator bar, not a brand fill.
// Brand colour on every current nav item is decoration — it says "this is our
// orange", not "you are here" — and it competes with whatever the page itself
// is using colour to mean. Position and weight carry the meaning instead, with
// the surface as support.
//
// The transparent border on the inactive state reserves the bar's width, so
// nothing shifts sideways as the active item moves.
// `xs` is the chrome's type size — the same one the theme already gives inputs,
// buttons, and menu items — so the navigation sits at the scale of everything
// else around the page rather than shouting over it. `NavLink` has no size prop
// for its label, hence the Styles API.
const LABEL_STYLE = { fontSize: "var(--mantine-font-size-xs)" } as const;

// One step below `xs`, which is already the smallest token. A heading names a
// group and then gets out of the way, so it should be the quietest type in the
// shell — derived from the scale rather than typed as a pixel value.
const SECTION_LABEL_SIZE = "calc(var(--mantine-font-size-xs) * 0.85)";

// A nav row is chrome, not content: it should read as one line of a list, not
// as a button. Mantine's default padding sizes it like a control, so the rows
// are tightened to roughly 28px. Derived from the spacing scale rather than
// typed as pixels, so a theme change still moves them.
const ROW_PADDING = {
  paddingBlock: "calc(var(--mantine-spacing-xs) / 2)",
  paddingInline: "var(--mantine-spacing-xs)",
} as const;

const ENTRY_STYLES = {
  root: {
    ...ROW_PADDING,
    borderRadius: 0,
    borderInlineStart: "2px solid transparent",
  },
  label: LABEL_STYLE,
} as const;

const ACTIVE_ENTRY_STYLES = {
  root: {
    ...ROW_PADDING,
    borderRadius: 0,
    borderInlineStart: "2px solid var(--mantine-color-text)",
  },
  label: { ...LABEL_STYLE, fontWeight: 600 },
} as const;

// The rail hides an entry's label, but Mantine still lays out the (now empty)
// body and its right margin, which would push the icon off-center. Collapsing
// both is the one thing here that a prop cannot express.
const RAIL_LINK_STYLES = {
  root: {
    justifyContent: "center",
    paddingInline: "var(--mantine-spacing-xs)",
    borderRadius: 0,
    borderInlineStart: "2px solid transparent",
  },
  body: { display: "none" },
  section: { marginInlineEnd: 0 },
  label: LABEL_STYLE,
} as const;

const ACTIVE_RAIL_LINK_STYLES = {
  ...RAIL_LINK_STYLES,
  root: {
    ...RAIL_LINK_STYLES.root,
    borderInlineStart: "2px solid var(--mantine-color-text)",
  },
} as const;

/**
 * The navigation tree.
 *
 * Sections are separated by space, not borders — the seam between groups is
 * what makes a dense list readable, and a rule between every block reads as
 * clutter. In the collapsed rail the section headings and labels drop out of
 * sight and each entry becomes an icon with its label as a tooltip.
 */
export function AdminShellNav({
  navigation,
  pathname,
  linkComponent,
  collapsed,
  activeItem,
  expandedKeys,
  navAriaLabel,
  onToggleExpanded,
  onExpandRail,
  onNavigate,
}: AdminShellNavProps) {
  if (navigation.length === 0) {
    return (
      <Box p="md">
        <Text c="dimmed" size="xs">
          No sections available.
        </Text>
      </Box>
    );
  }

  // The landmark lives here, not on `AppShell.Navbar` — that renders a plain
  // `div` with no `component` prop, so an `aria-label` on it would name
  // nothing. It also scopes the landmark to the links: the user block below is
  // an account menu, not navigation.
  return (
    <Stack aria-label={navAriaLabel} component="nav" gap={0} py="xs">
      {navigation.map((section, index) => (
        <Stack key={section.key} gap={0}>
          {/* A rule between sections and none inside them. Space alone is
              enough separation when a heading follows; a heading-less block
              needs the line to say the subject changed. */}
          {index > 0 && <Divider my="xs" />}

          {section.label && (
            <SectionHeading
              collapsed={collapsed}
              linkComponent={linkComponent}
              section={section}
            />
          )}

          {section.items.map((item) => (
            <AdminShellNavEntry
              key={item.key}
              activeItem={activeItem}
              collapsed={collapsed}
              depth={0}
              expandedKeys={expandedKeys}
              item={item}
              linkComponent={linkComponent}
              onExpandRail={onExpandRail}
              onNavigate={onNavigate}
              onToggleExpanded={onToggleExpanded}
              pathname={pathname}
            />
          ))}
        </Stack>
      ))}
    </Stack>
  );
}

interface SectionHeadingProps {
  section: AdminShellNavSection;
  collapsed: boolean;
  linkComponent: AdminShellLinkComponent;
}

/**
 * The heading row.
 *
 * A label, not a control. It is set smaller than the rows beneath it and dimmed
 * — the smallest type in the shell — because its job is to name a group and
 * then get out of the way. Anything that makes it look pressable invites a
 * click, and the only thing a click could do here is hide navigation.
 *
 * It carries no mark of its own either: a glyph on the heading would compete
 * with the glyphs on the rows it introduces, and there is only one column for
 * them to line up in.
 *
 * In the rail the whole row is hidden from sight but kept in the accessibility
 * tree — dropping it would strip the group's name from exactly the operator who
 * cannot see the icons.
 */
function SectionHeading({
  section,
  collapsed,
  linkComponent,
}: SectionHeadingProps) {
  const LinkComponent = linkComponent;

  const row = (
    <Group gap="xs" justify="space-between" px="xs" py={4} wrap="nowrap">
      <Text
        c="dimmed"
        fw={600}
        style={{ fontSize: SECTION_LABEL_SIZE, letterSpacing: "0.06em" }}
        truncate
        tt="uppercase"
      >
        {section.label}
      </Text>

      {section.action && (
        <Tooltip label={section.action.label} position="right" withArrow>
          <ActionIcon
            aria-label={section.action.label}
            color="gray"
            renderRoot={
              section.action.href
                ? (props) => (
                    <LinkComponent {...props} href={section.action?.href} />
                  )
                : undefined
            }
            size="xs"
            variant="subtle"
            onClick={section.action.onClick}
          >
            {section.action.icon ?? <PlusIcon size={12} />}
          </ActionIcon>
        </Tooltip>
      )}
    </Group>
  );

  return collapsed ? <VisuallyHidden>{row}</VisuallyHidden> : row;
}

function AdminShellNavEntry({
  item,
  depth,
  pathname,
  linkComponent,
  collapsed,
  activeItem,
  expandedKeys,
  onToggleExpanded,
  onExpandRail,
  onNavigate,
}: AdminShellNavEntryProps) {
  const hasChildren = Boolean(item.items?.length);
  const active = isNavItemActive(item, pathname);
  // Only the deepest matching leaf is the current page. A parent lit because a
  // child matched is "contains the current page", which is a different claim.
  const isCurrent = activeItem?.key === item.key;

  // Children are unreachable in the rail — no room to render them and no
  // chevron to open them — so a group there collapses to a link to its own href.
  const showChildren = hasChildren && !collapsed;
  const isRailIcon = collapsed && depth === 0;
  // An expanded group is an expander, never a link. That is Mantine's rule, not
  // a choice: `NavLink` calls `event.preventDefault()` on every click once it
  // has children, which cancels both a native anchor and `next/link`. Rendering
  // an `<a href>` there would look navigable and silently refuse. Give a group
  // that needs its own page an "Overview" child instead.
  //
  // On the rail the children are not rendered, so the group is a plain link
  // again and its `href` works normally.
  const asLink = Boolean(item.href) && !showChildren;

  // `renderRoot` rather than `component={linkComponent}`: Mantine's polymorphic
  // typing infers the element type at the call site, and a variable of type
  // `ElementType` gives it nothing to infer from. Rendering the element here
  // sidesteps the inference without a cast.
  const LinkComponent = linkComponent;

  const link = (
    <NavLink
      aria-current={isCurrent ? "page" : undefined}
      // The label is what a rail entry drops; a nested entry keeps it, because
      // nesting only ever renders in the expanded navbar.
      aria-label={isRailIcon ? item.label : undefined}
      childrenOffset="lg"
      component={asLink ? undefined : "button"}
      disabled={item.disabled}
      label={isRailIcon ? undefined : item.label}
      leftSection={item.icon}
      noWrap
      opened={showChildren ? expandedKeys.includes(item.key) : undefined}
      renderRoot={
        asLink
          ? (props) => <LinkComponent {...props} href={item.href} />
          : undefined
      }
      rightSection={collapsed ? undefined : item.badge}
      // Styling active by hand rather than through `active` + `variant`, which
      // would paint the brand fill this deliberately avoids.
      styles={
        isRailIcon
          ? active
            ? ACTIVE_RAIL_LINK_STYLES
            : RAIL_LINK_STYLES
          : active
            ? ACTIVE_ENTRY_STYLES
            : ENTRY_STYLES
      }
      variant="subtle"
      onClick={(event) => {
        if (item.disabled) {
          event.preventDefault();
          return;
        }
        // A group on the rail has nowhere to put its children and no href to
        // follow. Rather than being a control that does nothing, it opens the
        // navbar and expands itself — the operator asked to go in, so go in.
        if (hasChildren && collapsed && !item.href) {
          onExpandRail(item.key);
          return;
        }
        if (showChildren) {
          onToggleExpanded(item.key);
          return;
        }
        item.onClick?.();
        if (item.href) onNavigate();
      }}
    >
      {showChildren
        ? item.items?.map((child) => (
            <AdminShellNavEntry
              key={child.key}
              activeItem={activeItem}
              collapsed={collapsed}
              depth={depth + 1}
              expandedKeys={expandedKeys}
              item={child}
              linkComponent={linkComponent}
              onExpandRail={onExpandRail}
              onNavigate={onNavigate}
              onToggleExpanded={onToggleExpanded}
              pathname={pathname}
            />
          ))
        : undefined}
    </NavLink>
  );

  // Two reasons to wrap in a tooltip, and they do not overlap: a disabled entry
  // explains why it is unavailable, and a rail entry supplies the label its
  // icon replaced. Mantine strips pointer events from a disabled NavLink, so
  // that tooltip hangs off a wrapper which still receives them.
  if (item.disabled && item.disabledReason) {
    // On the rail the icon is the only thing shown, so the reason alone would
    // explain a control the operator cannot name. Lead with the label.
    const reason = isRailIcon
      ? `${item.label} — ${item.disabledReason}`
      : item.disabledReason;

    return (
      <Tooltip label={reason} position="right" withArrow>
        <Box>{link}</Box>
      </Tooltip>
    );
  }

  if (isRailIcon) {
    return (
      <Tooltip label={item.label} position="right" withArrow>
        {link}
      </Tooltip>
    );
  }

  return link;
}
