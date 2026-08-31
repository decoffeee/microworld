"use client";

import { createStore } from "zustand/vanilla";

import type { AdminShellState } from "./AdminShell.types.js";

interface CreateAdminShellStoreOptions {
  /** Seeds `collapsed`. Read once, at mount — it seeds state, it does not own it. */
  defaultCollapsed: boolean;
  /** Nav group keys open on first paint — the groups containing the active item. */
  defaultExpandedKeys: string[];
}

/**
 * One store per shell instance, never a module singleton — two shells on one
 * page (a nested admin area, a Storybook grid) must not share collapse state.
 */
export function createAdminShellStore({
  defaultCollapsed,
  defaultExpandedKeys,
}: CreateAdminShellStoreOptions) {
  return createStore<AdminShellState>()((set, get) => ({
    collapsed: defaultCollapsed,
    mobileOpen: false,
    expandedKeys: defaultExpandedKeys,

    setCollapsed: (collapsed) => set({ collapsed }),
    setMobileOpen: (mobileOpen) => set({ mobileOpen }),
    toggleMobile: () => set((s) => ({ mobileOpen: !s.mobileOpen })),
    closeMobile: () => set({ mobileOpen: false }),

    toggleExpanded: (key) => {
      const open = get().expandedKeys.includes(key);
      get().setExpanded(key, !open);
    },

    setExpanded: (key, expanded) =>
      set((s) => {
        const open = s.expandedKeys.includes(key);
        if (open === expanded) return s;
        return {
          expandedKeys: expanded
            ? [...s.expandedKeys, key]
            : s.expandedKeys.filter((k) => k !== key),
        };
      }),
  }));
}
