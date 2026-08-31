import type { WorkTab } from "../../CaseProfile.hooks";
import type { WorkTabsProps } from "./WorkTabs.types";

/** The single create action a tab offers, rendered in the card header. */
export interface WorkTabAction {
  label: string;
  onClick: () => void;
}

/**
 * Every tab's "new" sits in one place — the header's right slot, where "New
 * task" already was. A tab with nothing to create (Review rounds start from the
 * toolbar's submit-for-review) returns null and the slot stays empty.
 */
export function workTabAction(
  tab: WorkTab,
  handlers: Pick<
    WorkTabsProps,
    "onCreateTask" | "onRecordActivity" | "onAttachFile" | "onSubmitEvidence"
  > & { canAttach: boolean },
): WorkTabAction | null {
  switch (tab) {
    case "tasks":
      return handlers.onCreateTask
        ? { label: "New task", onClick: handlers.onCreateTask }
        : null;
    case "activity":
      return handlers.onRecordActivity
        ? { label: "Record activity", onClick: handlers.onRecordActivity }
        : null;
    case "files":
      // No organization resolved means no document scope to attach from.
      return handlers.onAttachFile && handlers.canAttach
        ? { label: "Attach a file", onClick: handlers.onAttachFile }
        : null;
    case "evidence":
      return handlers.onSubmitEvidence
        ? { label: "Submit evidence", onClick: handlers.onSubmitEvidence }
        : null;
    case "review":
      return null;
  }
}
