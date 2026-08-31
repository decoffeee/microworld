"use client";

import { create } from "zustand";

import { FOCUS_LIMIT } from "./module.api";

interface DashboardViewState {
  /** Real task ids manually chosen as today's focus (max `FOCUS_LIMIT`). */
  focusTaskIds: string[];
  setFocusTaskIds: (ids: string[]) => void;
  /** Add/remove a single task id, capped at `FOCUS_LIMIT` — a full picker no-ops. */
  toggleFocusTask: (id: string) => void;
}

export const useDashboardStore = create<DashboardViewState>((set) => ({
  focusTaskIds: [],
  setFocusTaskIds: (ids) => set({ focusTaskIds: ids.slice(0, FOCUS_LIMIT) }),
  toggleFocusTask: (id) =>
    set((s) => {
      if (s.focusTaskIds.includes(id)) {
        return { focusTaskIds: s.focusTaskIds.filter((f) => f !== id) };
      }
      if (s.focusTaskIds.length >= FOCUS_LIMIT) return s;
      return { focusTaskIds: [...s.focusTaskIds, id] };
    }),
}));
