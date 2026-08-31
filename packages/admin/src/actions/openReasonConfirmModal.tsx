"use client";

import { modals } from "@peppermint/ui";

import { ReasonConfirmModal } from "./ReasonConfirmModal/index.js";
import type { ReasonConfirmOptions } from "./ReasonConfirmModal/index.js";

/** Monotonic so two dialogues opened in one tick cannot collide on an id. */
let sequence = 0;

/**
 * Ask for a reason, then do the thing.
 *
 * The shared primitive behind roughly thirty call sites — close, reopen, unlink,
 * reject, cancel, override, archive. Centralised so the *shape* of a
 * consequential act is identical everywhere: a title naming the act, a sentence
 * saying what it does and what cannot be undone, a reason with a floor under it,
 * and a button labelled with the act rather than "Confirm".
 *
 * ```ts
 * openReasonConfirmModal({
 *   title: "Close this complaint",
 *   consequence:
 *     "The complaint stops accepting work. Reopening it later is a separate, recorded act.",
 *   confirmLabel: "Close the complaint",
 *   onConfirm: (reason) => closeMutation.mutateAsync({ reason }),
 * });
 * ```
 *
 * Two escapes are deliberately closed: the backdrop and the escape key do not
 * dismiss it. An irreversible act reached by accident must be *declined* by
 * choice, not lost by a stray click — and the operator's typed reason should not
 * evaporate because the pointer drifted. The close button stays, so the dialogue
 * is never a trap.
 */
export function openReasonConfirmModal(options: ReasonConfirmOptions): void {
  const { title, onCancel, ...rest } = options;
  const modalId = `reason-confirm-${(sequence += 1)}`;

  // `onCancel` must fire exactly once however the dialogue ends — the Cancel
  // button, the close button, or a programmatic close. It is owned here rather
  // than in the component so those three paths cannot double-fire it.
  let settled = false;
  const settle = () => {
    if (settled) return;
    settled = true;
    onCancel?.();
  };

  modals.open({
    modalId,
    title,
    closeOnClickOutside: false,
    closeOnEscape: false,
    onClose: settle,
    children: (
      <ReasonConfirmModal
        {...rest}
        close={() => {
          settled = true;
          modals.close(modalId);
        }}
        onCancel={settle}
        title={title}
      />
    ),
  });
}
