/**
 * The calendar's own lightweight task view-model — real `WorkTask`s are
 * mapped down to this shape by `calendarView.ts`, using the same cross-case
 * aggregation (`useMyTasks()`) the Tasks/Dashboard modules already use.
 * `category`/`tags` had no real equivalent and were dropped, along with the
 * detail modal's badges for them; `taskNumber`/`startDate` were unused view
 * fields and dropped too. Cards are colored by status, per the calendar's
 * visual language; urgent priority adds an accent marker on top.
 */

export type TaskStatus = "inbox" | "ongoing" | "hold" | "rejected";
export type TaskPriority = "urgent" | "important" | "normal";
export type TaskBoardFilter = "all" | "mine";

export interface TaskAssignee {
  name: string;
  initials: string;
  color: string;
}

export interface Task {
  id: string;
  title: string;
  status: TaskStatus;
  priority: TaskPriority;
  assignee: string;
  assignees?: TaskAssignee[];
  endDate?: string;
  description?: string;
}

export const STATUS_LABELS: Record<TaskStatus, string> = {
  inbox: "New",
  ongoing: "In Progress",
  hold: "On Hold",
  rejected: "Rejected",
};

export interface StatusStyle {
  /** strong accent — left bar, dot, focus-ring */
  accent: string;
  /** soft tinted card background */
  tint: string;
  /** readable foreground over the tint */
  fg: string;
}

/**
 * Task status → card palette. Distinct hue per status so a wall of cards reads at
 * a glance: In Progress = blue, New = violet, On Hold = amber, Rejected = rose.
 */
export const STATUS_STYLE: Record<TaskStatus, StatusStyle> = {
  ongoing: {
    accent: "rgb(44,110,202)",
    tint: "rgba(44,110,202,0.10)",
    fg: "rgb(38,92,168)",
  },
  inbox: {
    accent: "rgb(120,90,200)",
    tint: "rgba(120,90,200,0.10)",
    fg: "rgb(92,66,168)",
  },
  hold: {
    accent: "rgb(216,142,20)",
    tint: "rgba(216,142,20,0.14)",
    fg: "rgb(158,100,10)",
  },
  rejected: {
    accent: "rgb(206,78,72)",
    tint: "rgba(206,78,72,0.10)",
    fg: "rgb(178,52,46)",
  },
};

export function statusStyle(task: Task): StatusStyle {
  return STATUS_STYLE[task.status];
}

/** Urgent tasks get an accent (orange) marker regardless of status. */
export function isUrgent(task: Task): boolean {
  return task.priority === "urgent";
}

/** People on a task — assignees if present, else the single named owner. */
export function assigneeList(task: Task) {
  if (task.assignees?.length) return task.assignees;
  return [
    { name: task.assignee, initials: initialsOf(task.assignee), color: "gray" },
  ];
}

function initialsOf(name: string): string {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? "")
    .join("");
}
