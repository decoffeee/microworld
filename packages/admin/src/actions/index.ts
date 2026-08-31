/**
 * Row actions and consequential-act confirmations.
 *
 * Two ideas, shared so they cannot drift:
 *
 * - **`RowActionsMenu` / `rowActionsColumn`** — one dots menu for every table,
 *   enforcing "hidden beats disabled" and destructive-last.
 * - **`openReasonConfirmModal` / `openTypedConfirmModal`** — the two shapes a
 *   consequential act may take. Both state the consequence, both label the
 *   button with the act, and both make the operator supply something that
 *   cannot be produced by a reflex.
 *
 * A module must not hand-roll either. Add to this folder instead.
 */
export { RowActionsMenu } from "./RowActionsMenu/index.js";
export type { RowAction, RowActionsMenuProps } from "./RowActionsMenu/index.js";

export { rowActionsColumn } from "./rowActionsColumn.js";
export type { RowActionsColumnOptions } from "./rowActionsColumn.js";

export { openReasonConfirmModal } from "./openReasonConfirmModal.js";
export {
  ReasonConfirmModal,
  DEFAULT_REASON_MIN_LENGTH,
} from "./ReasonConfirmModal/index.js";
export type {
  ReasonConfirmModalProps,
  ReasonConfirmOptions,
} from "./ReasonConfirmModal/index.js";

export { openTypedConfirmModal } from "./openTypedConfirmModal.js";
export { TypedConfirmModal } from "./TypedConfirmModal/index.js";
export type {
  TypedConfirmModalProps,
  TypedConfirmOptions,
} from "./TypedConfirmModal/index.js";
