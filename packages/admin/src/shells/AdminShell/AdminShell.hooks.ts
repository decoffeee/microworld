"use client";

import { useEffect, useMemo, useRef, type RefObject } from "react";
import { useStore } from "zustand/react";

import {
  useAdminShellConfigContext,
  useAdminShellStoreContext,
} from "./AdminShell.context.js";
import type {
  AdminShellConfigContextValue,
  AdminShellState,
  AdminShellStore,
} from "./AdminShell.types.js";

const STORAGE_PREFIX = "adminShell:";

/**
 * The resolved shell configuration — navigation, pathname, link component, and
 * the collapse controls. Throws outside `<AdminShell>`.
 */
export function useAdminShell(): AdminShellConfigContextValue {
  return useAdminShellConfigContext();
}

/**
 * Subscribe to a slice of the shell's UI store. Call at the top level of a
 * component, like any hook, and keep the selector narrow — the component
 * re-renders whenever the selected value changes.
 *
 * ```tsx
 * const mobileOpen = useAdminShellStore((s) => s.mobileOpen);
 * ```
 */
export function useAdminShellStore<U>(
  selector: (state: AdminShellState) => U,
): U {
  const { store } = useAdminShellStoreContext();
  return useStore(store, selector);
}

/**
 * The collapse and mobile-drawer controls in one bundle.
 *
 * The returned object is memoised on its contents, so a consumer may pass any
 * of it into `React.memo` or a dependency array without re-rendering on every
 * parent render.
 */
export function useAdminShellCollapse() {
  const { collapsed, isControlled, setCollapsed, toggleCollapsed } =
    useAdminShell();
  const { store } = useAdminShellStoreContext();

  // Selected rather than read from getState(): the actions are stable, but
  // selecting them keeps that a property of the subscription rather than an
  // assumption about how the store's `set` merges.
  const mobileOpen = useStore(store, (s) => s.mobileOpen);
  const setMobileOpen = useStore(store, (s) => s.setMobileOpen);
  const toggleMobile = useStore(store, (s) => s.toggleMobile);
  const closeMobile = useStore(store, (s) => s.closeMobile);

  return useMemo(
    () => ({
      collapsed,
      isControlled,
      setCollapsed,
      toggleCollapsed,
      mobileOpen,
      setMobileOpen,
      toggleMobile,
      closeMobile,
    }),
    [
      collapsed,
      isControlled,
      setCollapsed,
      toggleCollapsed,
      mobileOpen,
      setMobileOpen,
      toggleMobile,
      closeMobile,
    ],
  );
}

/**
 * Mirrors the collapsed state into `localStorage`, and rehydrates from it once
 * on mount.
 *
 * Rehydration is an effect rather than a store initial value on purpose: the
 * server has no `localStorage`, so seeding the store from it would render a
 * different first paint on the client and trip a hydration mismatch. The cost
 * is one frame at the default width before a persisted rail collapses.
 *
 * Inert in controlled mode — there the caller owns the value and its storage.
 */
export function useCollapsePersistence({
  store,
  persistKey,
  collapsed,
  isControlled,
}: {
  store: AdminShellStore;
  persistKey: string | undefined;
  collapsed: boolean;
  isControlled: boolean;
}) {
  useEffect(() => {
    if (!persistKey || isControlled) return;
    try {
      const raw = localStorage.getItem(`${STORAGE_PREFIX}${persistKey}`);
      if (raw === null) return;
      store.getState().setCollapsed(raw === "true");
    } catch {
      // localStorage unavailable (private mode, blocked storage) — the default applies.
    }
    // Mount-only: later writes are the effect below, and re-reading would fight it.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Skipping the first run is what keeps the two effects from fighting. Both
  // run in the same commit as the rehydrate above, but `collapsed` here is
  // still the render's stale pre-rehydration value — writing it would stamp
  // the default straight back over the value just restored.
  const hasWritten = useRef(false);
  useEffect(() => {
    if (!persistKey || isControlled) return;
    if (!hasWritten.current) {
      hasWritten.current = true;
      return;
    }
    try {
      localStorage.setItem(`${STORAGE_PREFIX}${persistKey}`, String(collapsed));
    } catch {
      // Quota exceeded or storage blocked — persistence is a convenience, not state.
    }
  }, [persistKey, isControlled, collapsed]);
}

/**
 * Closes the mobile drawer when the route changes.
 *
 * The drawer is an overlay: after a tap navigates, leaving it open would hide
 * the page the operator just asked for. Desktop is unaffected — the navbar is
 * not an overlay there.
 */
export function useCloseMobileOnNavigate(
  store: AdminShellStore,
  pathname: string,
) {
  useEffect(() => {
    store.getState().closeMobile();
  }, [store, pathname]);
}

/**
 * Closes the mobile drawer when the viewport grows past the navbar breakpoint.
 *
 * `mobileOpen` is plain state; the layout switches on a media query. Without
 * this, resizing or rotating past the breakpoint leaves the drawer "open" on a
 * desktop layout where it is not an overlay — and the focus trap around it
 * stays armed, so Tab can no longer reach the page.
 */
export function useCloseMobileOnDesktop(
  store: AdminShellStore,
  breakpointQuery: string,
) {
  useEffect(() => {
    const media = window.matchMedia(breakpointQuery);

    const sync = () => {
      if (media.matches) store.getState().closeMobile();
    };

    sync();
    media.addEventListener("change", sync);
    return () => media.removeEventListener("change", sync);
  }, [store, breakpointQuery]);
}

/**
 * Closes the mobile drawer on Escape and returns focus to the control that
 * opened it.
 *
 * The drawer is an overlay without being a `Drawer` — `AppShell.Navbar` is a
 * plain element and brings no dialog behaviour of its own — so the two things
 * a keyboard user expects from an overlay have to be supplied here. The focus
 * trap is the third, and lives on the navbar element itself.
 */
export function useEscapeToCloseMobile({
  store,
  mobileOpen,
  returnFocusRef,
}: {
  store: AdminShellStore;
  mobileOpen: boolean;
  returnFocusRef: RefObject<HTMLElement | null>;
}) {
  useEffect(() => {
    if (!mobileOpen) return;

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      store.getState().closeMobile();
      returnFocusRef.current?.focus();
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [store, mobileOpen, returnFocusRef]);
}
