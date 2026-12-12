import { Text, modals } from "@peppermint/ui";

import { DELETE_CONSEQUENCE } from "./collections.constants";

/**
 * The two confirmations this module raises. Both restore the modal's padding
 * through `styles.inner` — the shared theme renders modal bodies edge-to-edge.
 */

const INNER_PADDING = { inner: { padding: 16 } };

/** Delete is permanent, so it names the collection and what goes with it. */
export function openDeleteCollectionModal(options: {
  name: string;
  onConfirm: () => void | Promise<void>;
}) {
  modals.openConfirmModal({
    title: `Delete “${options.name}”?`,
    children: <Text size="sm">{DELETE_CONSEQUENCE}</Text>,
    labels: { confirm: "Delete collection", cancel: "Keep it" },
    confirmProps: { color: "red" },
    styles: INNER_PADDING,
    onConfirm: options.onConfirm,
  });
}

/** Publish puts the *saved* window live, so the confirm says what that is. */
export function openPublishCollectionModal(options: {
  name: string;
  windowSentence: string;
  onConfirm: () => void;
}) {
  modals.openConfirmModal({
    title: `Publish “${options.name}”?`,
    children: <Text size="sm">{options.windowSentence}</Text>,
    labels: { confirm: "Publish", cancel: "Not yet" },
    styles: INNER_PADDING,
    onConfirm: options.onConfirm,
  });
}

/**
 * Resolves `true` only on an explicit confirm. Closing the modal any other way
 * resolves `false`, so a dismissed warning never saves.
 */
export function confirmLiveSlugChange(options: {
  from: string;
  to: string;
}): Promise<boolean> {
  return new Promise((resolve) => {
    modals.openConfirmModal({
      title: "Change the address of a live collection?",
      children: (
        <Text size="sm">
          /featured/{options.from} becomes /featured/{options.to}. Every link
          already shared to the old address will show “not found” — there is no
          redirect.
        </Text>
      ),
      labels: { confirm: "Change the slug", cancel: "Cancel" },
      confirmProps: { color: "red" },
      styles: INNER_PADDING,
      onConfirm: () => resolve(true),
      onCancel: () => resolve(false),
      onClose: () => resolve(false),
    });
  });
}
