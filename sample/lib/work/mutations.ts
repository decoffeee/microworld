"use client";

import {
  notifications,
  useMutation,
  useQueryClient,
  type QueryKey,
} from "@peppermint/ui";

import { getWorkErrorMessage } from "./errors";
import { workKeys } from "./queryKeys";
import {
  addReviewComment,
  archiveTask,
  archiveWork,
  assignTask,
  assignWork,
  attachDocument,
  blockTask,
  closeWork,
  completeTask,
  createTask,
  createWork,
  detachAttachment,
  decideReview,
  extendWorkDeadline,
  recordActivity,
  rejectEvidence,
  reopenWork,
  reorderTask,
  respondTaskAssignment,
  respondWorkAssignment,
  restoreWork,
  returnTaskUncompleted,
  startTask,
  startWork,
  submitEvidence,
  submitWorkForClosure,
  submitWorkForReview,
  unblockTask,
  verifyEvidence,
  type AddReviewCommentPayload,
  type AssignPayload,
  type AttachDocumentPayload,
  type BlockPayload,
  type ClosePayload,
  type CreateWorkPayload,
  type DecideReviewPayload,
  type CreateTaskPayload,
  type DeadlineExtendPayload,
  type DetachAttachmentPayload,
  type ReasonPayload,
  type RecordActivityPayload,
  type ReorderTaskPayload,
  type RespondAssignmentPayload,
  type ReturnTaskPayload,
  type SubmitEvidencePayload,
  type UnblockPayload,
  type VersionedCommand,
} from "./commands";

/**
 * Standard work-command mutation: runs the named command, then invalidates the
 * affected queries and surfaces a success/error notification. Errors map through
 * the frozen `getWorkErrorMessage` (409 version-conflict, 403, gated 503, …), so
 * a stale write shows "changed elsewhere — try again", never a silent overwrite.
 */
function useWorkMutation<TData, TVars>(options: {
  mutationFn: (vars: TVars) => Promise<TData>;
  successMessage: string;
  invalidateKeys: QueryKey[];
  /**
   * Set `false` when the caller owns error feedback (e.g. a form whose
   * `finalSubmitFn` already surfaces the message), to avoid a double toast.
   */
  notifyError?: boolean;
}) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: options.mutationFn,
    onSuccess: () => {
      options.invalidateKeys.forEach((queryKey) =>
        queryClient.invalidateQueries({ queryKey }),
      );
      notifications.show({ message: options.successMessage, color: "green" });
    },
    onError: (error: unknown) => {
      if (options.notifyError === false) return;
      notifications.show({
        message: getWorkErrorMessage(error),
        color: "red",
      });
    },
  });
}

/** Keys touched by any task command on a given work item. */
function taskKeys(workId: string): QueryKey[] {
  return [workKeys.tasks(workId), workKeys.item(workId)];
}

export function useCreateTask(workId: string) {
  return useWorkMutation({
    mutationFn: (payload: CreateTaskPayload) => createTask(workId, payload),
    successMessage: "Task created",
    invalidateKeys: taskKeys(workId),
  });
}

export function useReorderTask(workId: string) {
  return useWorkMutation({
    mutationFn: (payload: ReorderTaskPayload) => reorderTask(workId, payload),
    successMessage: "Tasks reordered",
    invalidateKeys: taskKeys(workId),
  });
}

export function useStartTask(workId: string) {
  return useWorkMutation({
    mutationFn: (vars: { taskId: string; payload?: VersionedCommand }) =>
      startTask(vars.taskId, vars.payload),
    successMessage: "Task started",
    invalidateKeys: taskKeys(workId),
  });
}

export function useCompleteTask(workId: string) {
  return useWorkMutation({
    mutationFn: (vars: { taskId: string; payload?: VersionedCommand }) =>
      completeTask(vars.taskId, vars.payload),
    successMessage: "Task completed",
    invalidateKeys: taskKeys(workId),
  });
}

export function useReturnTask(workId: string) {
  return useWorkMutation({
    mutationFn: (vars: { taskId: string; payload: ReturnTaskPayload }) =>
      returnTaskUncompleted(vars.taskId, vars.payload),
    successMessage: "Task returned",
    invalidateKeys: taskKeys(workId),
  });
}

export function useBlockTask(workId: string) {
  return useWorkMutation({
    mutationFn: (vars: { taskId: string; payload: BlockPayload }) =>
      blockTask(vars.taskId, vars.payload),
    successMessage: "Task blocked",
    invalidateKeys: taskKeys(workId),
  });
}

export function useUnblockTask(workId: string) {
  return useWorkMutation({
    mutationFn: (vars: { taskId: string; payload: UnblockPayload }) =>
      unblockTask(vars.taskId, vars.payload),
    successMessage: "Task unblocked",
    invalidateKeys: taskKeys(workId),
  });
}

export function useArchiveTask(workId: string) {
  return useWorkMutation({
    mutationFn: (vars: { taskId: string; payload?: VersionedCommand }) =>
      archiveTask(vars.taskId, vars.payload),
    successMessage: "Task archived",
    invalidateKeys: taskKeys(workId),
  });
}

/* ── Work-item lifecycle command hooks ────────────────────────────────────── */

/**
 * Create a new work item (case). Refreshes the work lists a new case can appear
 * in — the board plus the self-scoped dashboards (assignment routing lands the
 * case in "my pending assignments"). The form owns error feedback, so the
 * mutation stays quiet on error (`notifyError: false`).
 */
export function useCreateWork() {
  return useWorkMutation({
    mutationFn: (payload: CreateWorkPayload) => createWork(payload),
    successMessage: "Case created",
    invalidateKeys: [
      workKeys.items(),
      workKeys.myActive(),
      workKeys.myPendingAssignments(),
    ],
    notifyError: false,
  });
}

/** Keys touched by any work-item command. */
function workItemKeys(workId: string): QueryKey[] {
  return [workKeys.item(workId), workKeys.items()];
}

export function useStartWork(workId: string) {
  return useWorkMutation({
    mutationFn: (payload?: VersionedCommand) => startWork(workId, payload),
    successMessage: "Work started",
    invalidateKeys: workItemKeys(workId),
  });
}

export function useArchiveWork(workId: string) {
  return useWorkMutation({
    mutationFn: (payload?: VersionedCommand) => archiveWork(workId, payload),
    successMessage: "Work archived",
    invalidateKeys: workItemKeys(workId),
  });
}

export function useRestoreWork(workId: string) {
  return useWorkMutation({
    mutationFn: (payload?: VersionedCommand) => restoreWork(workId, payload),
    successMessage: "Work restored",
    invalidateKeys: workItemKeys(workId),
  });
}

export function useSubmitWorkForReview(workId: string) {
  return useWorkMutation({
    mutationFn: (payload?: VersionedCommand) =>
      submitWorkForReview(workId, payload),
    successMessage: "Submitted for review",
    invalidateKeys: workItemKeys(workId),
  });
}

export function useSubmitWorkForClosure(workId: string) {
  return useWorkMutation({
    mutationFn: (payload?: VersionedCommand) =>
      submitWorkForClosure(workId, payload),
    successMessage: "Submitted for closure",
    invalidateKeys: workItemKeys(workId),
  });
}

export function useReopenWork(workId: string) {
  return useWorkMutation({
    mutationFn: (payload: ReasonPayload) => reopenWork(workId, payload),
    successMessage: "Work reopened",
    invalidateKeys: workItemKeys(workId),
  });
}

export function useExtendDeadline(workId: string) {
  return useWorkMutation({
    mutationFn: (payload: DeadlineExtendPayload) =>
      extendWorkDeadline(workId, payload),
    successMessage: "Deadline extended",
    invalidateKeys: workItemKeys(workId),
  });
}

export function useCloseWork(workId: string) {
  return useWorkMutation({
    mutationFn: (payload: ClosePayload) => closeWork(workId, payload),
    successMessage: "Work closed",
    invalidateKeys: workItemKeys(workId),
  });
}

/* ── Activity ─────────────────────────────────────────────────────────────── */

export function useRecordActivity(workId: string) {
  return useWorkMutation({
    mutationFn: (payload: RecordActivityPayload) =>
      recordActivity(workId, payload),
    successMessage: "Activity recorded",
    invalidateKeys: [workKeys.activities(workId), workKeys.item(workId)],
  });
}

/* ── Evidence ─────────────────────────────────────────────────────────────── */

export function useSubmitEvidence(workId: string) {
  return useWorkMutation({
    mutationFn: (payload: SubmitEvidencePayload) =>
      submitEvidence(workId, payload),
    successMessage: "Evidence submitted",
    invalidateKeys: [workKeys.evidence(workId)],
  });
}

export function useVerifyEvidence(workId: string) {
  return useWorkMutation({
    mutationFn: (evidenceId: string) => verifyEvidence(evidenceId),
    successMessage: "Evidence verified",
    invalidateKeys: [workKeys.evidence(workId)],
  });
}

export function useRejectEvidence(workId: string) {
  return useWorkMutation({
    mutationFn: (evidenceId: string) => rejectEvidence(evidenceId),
    successMessage: "Evidence rejected",
    invalidateKeys: [workKeys.evidence(workId)],
  });
}

/* ── Review ───────────────────────────────────────────────────────────────── */

export function useDecideReview(workId: string) {
  return useWorkMutation({
    mutationFn: (vars: { reviewId: string; payload: DecideReviewPayload }) =>
      decideReview(vars.reviewId, vars.payload),
    successMessage: "Review decided",
    invalidateKeys: [workKeys.reviews(workId), workKeys.item(workId)],
  });
}

export function useAddReviewComment(workId: string) {
  return useWorkMutation({
    mutationFn: (vars: {
      reviewId: string;
      payload: AddReviewCommentPayload;
    }) => addReviewComment(vars.reviewId, vars.payload),
    successMessage: "Comment added",
    invalidateKeys: [workKeys.reviews(workId)],
  });
}

/* ── Assignment ───────────────────────────────────────────────────────────── */

function onAssignError(error: unknown) {
  notifications.show({ message: getWorkErrorMessage(error), color: "red" });
}

/**
 * Issues a task assignment. Doesn't change `current_assignee` yet — that only
 * happens once the recipient accepts (`useRespondTaskAssignment`) — so this
 * only needs to invalidate the pending-assignments list, not the task tree.
 * Takes `taskId`/`payload` per call rather than binding a `workId` at hook
 * creation, since a cross-case surface (the Tasks board, an assign action
 * opened from any case) acts on tasks from many different cases.
 */
export function useAssignTask() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (vars: { taskId: string; payload: AssignPayload }) =>
      assignTask(vars.taskId, vars.payload),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: workKeys.myPendingAssignments(),
      });
      notifications.show({ message: "Assignment sent", color: "green" });
    },
    onError: onAssignError,
  });
}

/** Issues a work-item (case) assignment. Same per-call shape as `useAssignTask`. */
export function useAssignWork() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (vars: { workId: string; payload: AssignPayload }) =>
      assignWork(vars.workId, vars.payload),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: workKeys.myPendingAssignments(),
      });
      notifications.show({ message: "Assignment sent", color: "green" });
    },
    onError: onAssignError,
  });
}

/**
 * Responds to a pending task assignment. Acceptance sets `current_assignee`
 * atomically, so the owning case's task tree needs refreshing alongside the
 * recipient's own pending-assignments queue.
 */
export function useRespondTaskAssignment() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (vars: {
      assignmentId: string;
      workId: string;
      payload: RespondAssignmentPayload;
    }) => respondTaskAssignment(vars.assignmentId, vars.payload),
    onSuccess: (_data, vars) => {
      [
        workKeys.myPendingAssignments(),
        workKeys.tasks(vars.workId),
        workKeys.item(vars.workId),
      ].forEach((queryKey) => queryClient.invalidateQueries({ queryKey }));
      notifications.show({ message: "Response recorded", color: "green" });
    },
    onError: onAssignError,
  });
}

/**
 * Responds to a pending work-item (case) assignment. Acceptance moves
 * `current_owner` atomically and the item out of `assignment_pending`, so
 * both the item itself and "my active work" need refreshing.
 */
export function useRespondWorkAssignment() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (vars: {
      assignmentId: string;
      workId: string;
      payload: RespondAssignmentPayload;
    }) => respondWorkAssignment(vars.assignmentId, vars.payload),
    onSuccess: (_data, vars) => {
      [
        workKeys.myPendingAssignments(),
        workKeys.myActive(),
        workKeys.item(vars.workId),
        workKeys.items(),
      ].forEach((queryKey) => queryClient.invalidateQueries({ queryKey }));
      notifications.show({ message: "Response recorded", color: "green" });
    },
    onError: onAssignError,
  });
}

/**
 * Attach a document to a work item.
 *
 * Invalidates the attachment list and the work item, but deliberately NOT
 * anything in `documents` — attaching does not change the document, only the
 * link. The attachment succeeds immediately even when the file is still
 * awaiting a malware verdict; the panel branches on the document's own
 * `is_retrievable` rather than on this succeeding.
 */
export function useAttachDocument(workId: string) {
  return useWorkMutation({
    mutationFn: (payload: AttachDocumentPayload) =>
      attachDocument(workId, payload),
    successMessage: "File attached",
    invalidateKeys: [workKeys.attachments(workId), workKeys.item(workId)],
  });
}

/**
 * Detach a document. The success copy says "detached", never "removed" — the
 * ledger row survives with `detached_at` set, and the historical link plus its
 * security snapshot outlive the detach.
 */
export function useDetachAttachment(workId: string) {
  return useWorkMutation({
    mutationFn: (vars: {
      attachmentId: string;
      payload?: DetachAttachmentPayload;
    }) => detachAttachment(vars.attachmentId, vars.payload),
    successMessage: "File detached",
    invalidateKeys: [workKeys.attachments(workId), workKeys.item(workId)],
  });
}
