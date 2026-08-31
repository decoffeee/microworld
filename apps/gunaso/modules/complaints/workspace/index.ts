export { WorkspaceShell } from "./workspace";
export { LayoutComplaintWorkspace } from "./workspace.layout";
export type {
  WorkspaceShellProps,
  WorkspaceTabPanelProps,
} from "./workspace.shell.types";

export { WorkspaceHeader, WorkspaceTabs } from "./components";

export {
  complaintKeys,
  useChangeStatus,
  useComplaint,
  useUpdateStaffSummary,
} from "./workspace.hooks";

export {
  availableStatusMoves,
  CLOSE_MOVE,
  FORWARDING_OWNED_STATUSES,
  MINIMUM_REASON_LENGTH,
  REASON_REQUIRED_SOURCE_STATUSES,
  REOPEN_MOVE,
  tabHref,
  WORKSPACE_TABS,
} from "./workspace.constants";

export type {
  ComplainantIdentity,
  ComplaintRecord,
  DualDate,
  StatusMove,
  WorkspaceTab,
} from "./workspace.types";
