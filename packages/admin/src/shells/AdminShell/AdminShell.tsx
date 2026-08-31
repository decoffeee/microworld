"use client";

import { useCallback, useMemo, useRef } from "react";
import { useStore } from "zustand/react";
import {
  ActionIcon,
  AppShell,
  Box,
  FocusTrap,
  Group,
  ScrollArea,
  Stack,
  Tooltip,
} from "@peppermint/ui";
import {
  ArrowLineLeftIcon,
  ArrowLineRightIcon,
  IconContext,
} from "@peppermint/ui/icons";

import {
  AdminShellConfigContext,
  AdminShellStoreContext,
} from "./AdminShell.context.js";
import {
  useCloseMobileOnDesktop,
  useCloseMobileOnNavigate,
  useCollapsePersistence,
  useEscapeToCloseMobile,
} from "./AdminShell.hooks.js";
import { createAdminShellStore } from "./AdminShell.store.js";
import {
  findActiveNavItem,
  getDefaultExpandedKeys,
} from "./AdminShell.utils.js";
import {
  AdminShellHeader,
  AdminShellNav,
  AdminShellSearch,
  AdminShellUserMenu,
} from "./components/index.js";
import type {
  AdminShellConfigContextValue,
  AdminShellProps,
  AdminShellStoreContextValue,
} from "./AdminShell.types.js";

/** Expanded navbar width, in px. */
export const ADMIN_SHELL_NAVBAR_WIDTH = 264;
/** Collapsed rail width, in px — one icon plus its breathing room. */
export const ADMIN_SHELL_RAIL_WIDTH = 68;
/** Header height, in px. Also the height of the navbar's brand section. */
export const ADMIN_SHELL_HEADER_HEIGHT = 40;

/**
 * The chrome. One surface for the whole frame — navbar and ground alike.
 *
 * There is no seam between the navigation and the field around the panel
 * because they are not two things: the frame is one continuous surface with a
 * single object floating on it. That is also why the navbar carries no border
 * — a rule between two identical surfaces draws a boundary where there is no
 * change, and the gutter already says where the column ends.
 *
 * Written as `light-dark()` rather than as two rules in a stylesheet because
 * this package ships no CSS: `@peppermint/admin` is built by `tsc`, which
 * copies no `.module.css` into `dist`, so every value here has to be
 * expressible as a Mantine prop.
 */
const CHROME_SURFACE =
  "light-dark(var(--mantine-color-gray-1), var(--mantine-color-dark-8))";

/**
 * The content panel — the box the page is drawn in.
 *
 * Inset from every edge by the shell's padding, bordered, and rounded, so the
 * work reads as one object on the ground rather than as whatever is left over
 * after the chrome. It is a flex column with `minHeight: 0`, which is the piece
 * that is easy to lose: without it a flex child refuses to shrink below its
 * content and every inner `overflow: auto` stops working — that is what lets a
 * board or a long table scroll *inside* the panel while the module's own header
 * and toolbar stay in view.
 *
 * `overflow: hidden` so the rounded corners actually clip what the header band
 * and the body draw into them; the body below does the scrolling.
 *
 * Now that the chrome is one unbroken surface, this border is the only one left
 * in the shell — which is the point. One line, around the one thing being read.
 */
const CONTENT_SURFACE = {
  display: "flex",
  flexDirection: "column",
  flex: 1,
  minHeight: 0,
  overflow: "hidden",
  border: "1px solid var(--mantine-color-default-border)",
  borderRadius: "var(--mantine-radius-md)",
  backgroundColor: "var(--mantine-color-body)",
} as const;

/**
 * The header band, at the top of the panel.
 *
 * No background of its own — it is the panel's own surface, and a rule under it
 * is all that separates the trail from the page. `flexShrink: 0` because it is
 * a fixed band: the body below it is what absorbs the height.
 */
const CONTENT_HEADER = {
  flexShrink: 0,
  borderBottom: "1px solid var(--mantine-color-default-border)",
} as const;

/**
 * The page's own region inside the panel.
 *
 * `overflow: auto` rather than `hidden`, because the two kinds of page want
 * opposite things. A board or a table pins itself to this height and scrolls
 * its own inner region, so this never fires for them. A page that is simply as
 * tall as its content has no inner scroller of its own, and `hidden` would
 * silently cut off whatever ran past the fold.
 */
const CONTENT_BODY = {
  display: "flex",
  flexDirection: "column",
  flex: 1,
  minHeight: 0,
  overflow: "auto",
  // The scroll stops here. `none` rather than `contain` because there are two
  // separate things to refuse: chaining, which would hand a flick that reaches
  // the end of a table on to the document behind it, and the elastic bounce at
  // either end, which makes a pinned panel look unmoored from the frame it is
  // pinned to.
  overscrollBehavior: "none",
} as const;

// The navbar switches between drawer and rail at Mantine's `sm`. Kept in one
// place because `AppShell` takes the token and `matchMedia` takes the width.
/**
 * Every icon in the chrome renders bold.
 *
 * Set once through Phosphor's own context rather than as a `weight` prop on
 * each call site — that way an icon the *app* supplies in its nav config obeys
 * it too, with no rule for consumers to remember and no way for one row's glyph
 * to end up lighter than its neighbours.
 *
 * Chrome only, and now in two places: the navbar, and the header band inside
 * the content panel. `children` is deliberately outside both, so page content
 * keeps the repo default of `regular`.
 *
 * `color` and `size` repeat Phosphor's own context defaults: `IconBase` reads
 * them off the context object, and an omitted `size` renders an SVG with no
 * width at all.
 */
const CHROME_ICONS = {
  color: "currentColor",
  size: "1em",
  weight: "bold",
  mirrored: false,
} as const;

const NAVBAR_BREAKPOINT = "sm";
const NAVBAR_BREAKPOINT_QUERY = "(min-width: 48em)";

/**
 * The admin layout: header, collapsible sidenav, and the page.
 *
 * ```tsx
 * "use client";
 * import { usePathname } from "next/navigation";
 * import Link from "next/link";
 * import { AdminShell } from "@peppermint/admin";
 *
 * export function LayoutAdmin({ children }: { children: React.ReactNode }) {
 *   return (
 *     <AdminShell
 *       linkComponent={Link}
 *       navigation={NAVIGATION}
 *       pathname={usePathname()}
 *       persistKey="gunaso"
 *     >
 *       {children}
 *     </AdminShell>
 *   );
 * }
 * ```
 *
 * The shell holds no routing state: it is told the `pathname` and derives every
 * active state from it, which is what keeps it framework-agnostic.
 */
export function AdminShell({
  navigation,
  pathname,
  surface = CHROME_SURFACE,
  linkComponent = "a",
  header,
  breadcrumbs,
  search,
  brand,
  brandCollapsed,
  user,
  children,
  collapsible = true,
  defaultCollapsed = false,
  collapsed: collapsedProp,
  onCollapsedChange,
  persistKey,
  navbarWidth = ADMIN_SHELL_NAVBAR_WIDTH,
  navbarCollapsedWidth = ADMIN_SHELL_RAIL_WIDTH,
  headerHeight = ADMIN_SHELL_HEADER_HEIGHT,
  footer,
  navAriaLabel = "Main",
}: AdminShellProps) {
  const isControlled = collapsedProp !== undefined;

  // Store created once at mount via a lazy ref guard — one store per shell
  // instance, never a module singleton. The initial values are read once here
  // and deliberately not resynced: they seed state, they do not own it.
  const storeRef = useRef<ReturnType<typeof createAdminShellStore> | null>(
    null,
  );
  if (storeRef.current === null) {
    storeRef.current = createAdminShellStore({
      defaultCollapsed,
      defaultExpandedKeys: getDefaultExpandedKeys(navigation, pathname),
    });
  }
  const store = storeRef.current;

  const storeCollapsed = useStore(store, (s) => s.collapsed);
  const mobileOpen = useStore(store, (s) => s.mobileOpen);
  const expandedKeys = useStore(store, (s) => s.expandedKeys);

  // Controlled mode renders the prop and never writes the store; the caller is
  // the single source of truth, and `onCollapsedChange` is the only way the
  // value moves.
  // `collapsible: false` pins it open. Checked here rather than at each call
  // site so nothing downstream can render a rail the app has turned off.
  const collapsed =
    collapsible && (isControlled ? collapsedProp : storeCollapsed);

  const setCollapsed = useCallback(
    (next: boolean) => {
      if (!isControlled) store.getState().setCollapsed(next);
      onCollapsedChange?.(next);
    },
    [isControlled, store, onCollapsedChange],
  );

  const toggleCollapsed = useCallback(() => {
    setCollapsed(!collapsed);
  }, [setCollapsed, collapsed]);

  const railLabel = collapsed ? "Expand navigation" : "Collapse navigation";

  // Rendered in two different places depending on the state, so it is built
  // once — the control must be the same object in both, not two that drift.
  const railToggle = (
    <Tooltip label={railLabel} position="right" visibleFrom="sm" withArrow>
      <ActionIcon
        aria-label={railLabel}
        aria-pressed={collapsed}
        color="gray"
        size="sm"
        variant="subtle"
        visibleFrom="sm"
        onClick={toggleCollapsed}
      >
        {/*
          The glyph names the action, not the state, and so flips with it — the
          same way `railLabel` above already does. A sidebar glyph said "this is
          a sidebar", which the operator could see; these say which way it is
          about to move.

          Phosphor draws the bar as the edge being travelled to: `->|` when
          collapsed, because pressing pushes the column out to the right, and
          `|<-` when open, because pressing pulls it back in. A single fixed
          arrow would be pointing the wrong way half the time, which is worse
          than the neutral icon it replaced.
        */}
        {collapsed ? (
          <ArrowLineRightIcon size={16} />
        ) : (
          <ArrowLineLeftIcon size={16} />
        )}
      </ActionIcon>
    </Tooltip>
  );

  // The mobile drawer is an overlay that AppShell does not treat as a dialog,
  // so the escape hatch and the focus return are wired here by hand.
  const burgerRef = useRef<HTMLButtonElement>(null);

  useCollapsePersistence({ store, persistKey, collapsed, isControlled });
  useCloseMobileOnNavigate(store, pathname);
  useCloseMobileOnDesktop(store, NAVBAR_BREAKPOINT_QUERY);
  useEscapeToCloseMobile({ store, mobileOpen, returnFocusRef: burgerRef });

  const toggleMobile = useStore(store, (s) => s.toggleMobile);
  const closeMobile = useStore(store, (s) => s.closeMobile);
  const toggleExpanded = useStore(store, (s) => s.toggleExpanded);
  const setExpanded = useStore(store, (s) => s.setExpanded);

  // A group activated on the rail opens the navbar and expands itself — the
  // rail has nowhere to render children, so the alternative is a dead control.
  const expandRail = useCallback(
    (key: string) => {
      setCollapsed(false);
      setExpanded(key, true);
    },
    [setCollapsed, setExpanded],
  );

  // The single item that owns the current path. Resolved once here rather than
  // per entry so exactly one element carries `aria-current="page"`.
  const activeItem = useMemo(
    () => findActiveNavItem(navigation, pathname),
    [navigation, pathname],
  );

  const configValue = useMemo<AdminShellConfigContextValue>(
    () => ({
      navigation,
      pathname,
      linkComponent,
      header,
      breadcrumbs,
      search,
      brand,
      brandCollapsed,
      user,
      footer,
      navAriaLabel,
      navbarWidth,
      navbarCollapsedWidth,
      headerHeight,
      collapsed,
      isControlled,
      setCollapsed,
      toggleCollapsed,
    }),
    [
      navigation,
      pathname,
      linkComponent,
      header,
      breadcrumbs,
      search,
      brand,
      brandCollapsed,
      user,
      footer,
      navAriaLabel,
      navbarWidth,
      navbarCollapsedWidth,
      headerHeight,
      collapsed,
      isControlled,
      setCollapsed,
      toggleCollapsed,
    ],
  );

  // Stable for the shell's lifetime — consumers subscribe to slices themselves
  // via useAdminShellStore().
  const storeValue = useMemo<AdminShellStoreContextValue>(
    () => ({ store }),
    [store],
  );

  return (
    <AdminShellConfigContext.Provider value={configValue}>
      <AdminShellStoreContext.Provider value={storeValue}>
        <AppShell
          // The ground, on the root rather than on the two regions that sit on
          // it. Painting the navbar and the main region separately works for a
          // flat colour and breaks the moment the value is a gradient: each
          // element would restart it against its own box, and the two halves
          // would meet in a visible seam down the edge of the rail. One surface,
          // one paint, and the regions below are transparent over it.
          bg={surface}
          // No `header` slot. The header is not a region of the shell any more
          // — it is the top band of the content panel, rendered inside `Main`.
          // Declaring it here anyway would reserve `headerHeight` of empty
          // space above a panel that already draws its own.
          layout="alt"
          // No border on the navbar. It and the ground behind the panel are the
          // same surface now, and a rule between two identical surfaces marks a
          // boundary where nothing changes. The gutter says where the column
          // ends.
          withBorder={false}
          navbar={{
            width: collapsed ? navbarCollapsedWidth : navbarWidth,
            breakpoint: NAVBAR_BREAKPOINT,
            // Desktop never hides the navbar — it narrows to the rail, so the
            // operator's location stays on screen at every width.
            collapsed: { mobile: !mobileOpen, desktop: false },
          }}
          // No padding here. `AppShell`'s own padding is symmetric by
          // construction — it lands on all four sides of `Main` — and the
          // gutter this shell wants is not. The three sides it does want are
          // set on `Main` itself, below.
          p={0}
        >
          <IconContext.Provider value={CHROME_ICONS}>
            {/* Trapping focus only while the drawer is open — on desktop the
              navbar is part of the page and must not hold focus captive. */}
            <FocusTrap active={mobileOpen}>
              <AppShell.Navbar bg="transparent">
                {(brand || collapsible) && (
                  <AppShell.Section>
                    {/* Unfilled, like the rest of the chrome. Brand colour in
                        this row belongs to the mark the app passes in `brand`,
                        not to the row — a filled bar is a block of colour that
                        means nothing, where a coloured mark is the logo.

                        Side by side when there is width for both. On the rail
                        they stack instead: the mark keeps `headerHeight` and
                        the control takes its own row underneath. Dropping the
                        mark to make room would trade the thing that identifies
                        the product for a button.

                        The row carries no rule under it. The only border left
                        in the shell is the panel's, and the brand keeps
                        `headerHeight` so it still occupies the same band the
                        panel's header does — alignment now says what a line
                        used to. */}
                    {collapsed ? (
                      <Stack gap={0}>
                        <Group
                          h={headerHeight}
                          justify="center"
                          px="xs"
                          wrap="nowrap"
                        >
                          {brandCollapsed ?? brand}
                        </Group>

                        {collapsible && (
                          <Group justify="center" pt="xs" wrap="nowrap">
                            {railToggle}
                          </Group>
                        )}
                      </Stack>
                    ) : (
                      <Group
                        gap="xs"
                        h={headerHeight}
                        justify="space-between"
                        px="md"
                        wrap="nowrap"
                      >
                        <Group gap="xs" miw={0} wrap="nowrap">
                          {brand}
                        </Group>
                        {collapsible && railToggle}
                      </Group>
                    )}
                  </AppShell.Section>
                )}

                {search && (
                  <AppShell.Section px="xs" pt="xs">
                    {/* On the rail the control is a lone icon button in a 68px
                        column; without this it sits against the left edge while
                        every nav icon below it is centred. */}
                    <Group
                      justify={collapsed ? "center" : undefined}
                      wrap="nowrap"
                    >
                      <AdminShellSearch collapsed={collapsed} search={search} />
                    </Group>
                  </AppShell.Section>
                )}

                {/* The nav list is the shell's other scroller. It gets the
                    same refusal as the panel's body — a long nav flicked past
                    its end must not hand the gesture to anything behind it.
                    On `viewportProps` because that is the element ScrollArea
                    actually scrolls; the root only holds the scrollbars. */}
                <AppShell.Section
                  component={ScrollArea}
                  grow
                  viewportProps={{ style: { overscrollBehavior: "none" } }}
                >
                  <AdminShellNav
                    activeItem={activeItem}
                    collapsed={collapsed}
                    expandedKeys={expandedKeys}
                    linkComponent={linkComponent}
                    navAriaLabel={navAriaLabel}
                    navigation={navigation}
                    onExpandRail={expandRail}
                    onNavigate={closeMobile}
                    onToggleExpanded={toggleExpanded}
                    pathname={pathname}
                  />
                </AppShell.Section>

                {user && (
                  <AppShell.Section>
                    <AdminShellUserMenu
                      collapsed={collapsed}
                      linkComponent={linkComponent}
                      user={user}
                    />
                  </AppShell.Section>
                )}

                {footer && <AppShell.Section>{footer}</AppShell.Section>}
              </AppShell.Navbar>
            </FocusTrap>
          </IconContext.Provider>

          {/*
            A flex column, so a page that wants the full height can take it with
            `flex: 1` rather than a `height: 100%` that has nothing definite to
            resolve against (Mantine sets `min-height`, not `height`, on Main).
            That is what lets a table or a form pin its own footer.
          */}
          <AppShell.Main
            bg="transparent"
            // The gutter around the content panel — not an inset on the content.
            //
            // Three sides, not four. Top, bottom and right hold the panel off
            // the frame; the left is flush against the navbar so the panel
            // starts exactly where the navigation column ends. A gutter there
            // would stack on top of the navbar's own inner padding and read as
            // a gap twice the size of the other three.
            //
            // `pl` is deliberately absent rather than `0`: with `layout="alt"`
            // Mantine puts the navbar's width in `Main`'s `padding-inline-start`,
            // and setting a left padding here overwrites that offset — the page
            // would slide under the navbar.
            //
            // `pe`, not `pr`: Mantine writes the right side as
            // `padding-inline-end`, so the logical prop overrides the same
            // declaration rather than winning a race against it with the
            // physical one.
            //
            // The gutter stops at the panel. The shell still cannot see its
            // content, and padding that pushed the *page* inward would be wrong
            // for every full-bleed surface (`DataTableShell` and `FormShell`
            // both draw edge-to-edge header and footer bands). Inside the panel
            // the page is still edge-to-edge, and pages still own their gutters.
            pe="xs"
            py="xs"
            style={{
              display: "flex",
              flexDirection: "column",
              // `height`, not Mantine's `min-height`. A minimum lets the flex
              // column grow with its content, which puts the scrollbar on the
              // document — and a document that scrolls carries the panel and
              // the fixed navbar past each other. A definite height is also
              // what `flex: 1` on the panel resolves against, so the panel is
              // exactly the viewport less its gutter and the scrolling happens
              // inside it, which is the whole arrangement. `box-sizing` is
              // `border-box`, so the vertical gutter comes out of this height
              // rather than adding to it.
              height: "100dvh",
              // Nothing may escape. With the panel pinned to this height there
              // is nothing to reveal by scrolling here, so any scroll on this
              // element is a bounce.
              overflow: "hidden",
              overscrollBehavior: "none",
            }}
          >
            <Box style={CONTENT_SURFACE}>
              {/* The one place in `Main` that is chrome rather than page, so the
                  bold-icon provider is reopened around it and closed again
                  before `children` — page content keeps the repo default of
                  `regular`.

                  `h` is set here rather than inside the header, which sizes
                  itself to its parent: it used to inherit the height from
                  `AppShell.Header`, and inside the panel there is nothing to
                  inherit it from. */}
              <Box h={headerHeight} style={CONTENT_HEADER}>
                <IconContext.Provider value={CHROME_ICONS}>
                  <AdminShellHeader
                    breadcrumbs={breadcrumbs}
                    burgerRef={burgerRef}
                    header={header}
                    linkComponent={linkComponent}
                    mobileOpen={mobileOpen}
                    onToggleMobile={toggleMobile}
                  />
                </IconContext.Provider>
              </Box>

              <Box style={CONTENT_BODY}>{children}</Box>
            </Box>
          </AppShell.Main>
        </AppShell>
      </AdminShellStoreContext.Provider>
    </AdminShellConfigContext.Provider>
  );
}
