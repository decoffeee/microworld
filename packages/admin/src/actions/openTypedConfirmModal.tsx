"use client";

import { modals } from "@peppermint/ui";

import { TypedConfirmModal } from "./TypedConfirmModal/index.js";
import type { TypedConfirmOptions } from "./TypedConfirmModal/index.js";

let sequence = 0;

/**
 * Confirm by typing the record's identifier.
 *
 * Use where `openReasonConfirmModal` is not enough — an act that is
 * irreversible *and* whose likeliest failure is being performed on the wrong
 * record. Everything else should take the reason dialogue; if every dangerous
 * act demands typing, operators learn to copy-paste and the defence is gone.
 */
export function openTypedConfirmModal(options: TypedConfirmOptions): void {
  const { title, onCancel, ...rest } = options;
  const modalId = `typed-confirm-${(sequence += 1)}`;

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
      <TypedConfirmModal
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
