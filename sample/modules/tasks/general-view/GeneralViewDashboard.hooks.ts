"use client";

import { useMemo } from "react";

import {
  actorInitials,
  actorLabel,
  avatarColorForId,
  type Directory,
  type DirectoryUser,
  type TaskWithWork,
} from "@/lib/work";

/** A roster member derived from the tasks' unique `current_assignee` ids. */
export interface RosterMember {
  id: string;
  name: string;
  initials: string;
  color: string;
}

export interface TeamMembersResult {
  members: RosterMember[];
  /** Top-level task count per assignee id. */
  taskCountByMember: Record<string, number>;
}

/**
 * Builds the member roster from the real assignees on the visible tasks —
 * mintflow has no team-directory endpoint, so the roster is exactly the set of
 * people currently assigned a task, resolved to names via the actor directory.
 * Only top-level tasks are counted (they are what the board/list display).
 */
export function useTeamMembers(
  tasks: TaskWithWork[] | undefined,
  actorDir: Directory<DirectoryUser>,
): TeamMembersResult {
  return useMemo(() => {
    const counts: Record<string, number> = {};
    const ids: string[] = [];

    for (const task of tasks ?? []) {
      if (task.parent_task !== null) continue;
      const id = task.current_assignee;
      if (!id) continue;
      if (!(id in counts)) {
        counts[id] = 0;
        ids.push(id);
      }
      counts[id] += 1;
    }

    const members: RosterMember[] = ids
      .map((id) => ({
        id,
        name: actorLabel(id, actorDir),
        initials: actorInitials(id, actorDir),
        color: avatarColorForId(id),
      }))
      .sort((a, b) => a.name.localeCompare(b.name));

    return { members, taskCountByMember: counts };
  }, [tasks, actorDir]);
}
