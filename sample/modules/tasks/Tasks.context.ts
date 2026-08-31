"use client";

import { createContext, useContext } from "react";

import type { Directory, DirectoryUser } from "@/lib/work";

/**
 * Shared actor directory for the tasks subtree. The board cards, list rows, and
 * team-member panel all resolve `current_assignee` UUIDs to names/initials —
 * threading a resolver through every prop chain would be noise, so it lives in
 * context (per CLAUDE.md: context when >2 descendants need the same value).
 */
export interface TasksContextValue {
  actorDir: Directory<DirectoryUser>;
}

export const TasksContext = createContext<TasksContextValue | null>(null);

export function useTasksContext(): TasksContextValue {
  const ctx = useContext(TasksContext);
  if (!ctx) {
    throw new Error(
      "useTasksContext must be used within <TasksContext.Provider>",
    );
  }
  return ctx;
}
