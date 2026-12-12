import { Text, modals } from "@peppermint/ui";

import { openBlockedDialog } from "./components/blocked-dialog";
import {
  PRODUCT_DELETE_CONSEQUENCE,
  productsErrorCode,
} from "./products.constants";

/**
 * Delete is permanent, so it always confirms — from the editor's header and
 * from the list's row menu alike. The modal's padding is restored through
 * `styles.inner`: the shared theme renders modal bodies edge-to-edge.
 *
 * `remove` is the mutation; a refusal because the product is not a
 * never-published draft (or has history) gets the explanation dialog, every
 * other failure is the mutation's own notification.
 */
export function openDeleteProductModal(options: {
  name?: string;
  remove: () => Promise<unknown>;
  onDeleted?: () => void;
}) {
  modals.openConfirmModal({
    title: options.name ? `Delete “${options.name}”?` : "Delete this product?",
    children: <Text size="sm">{PRODUCT_DELETE_CONSEQUENCE}</Text>,
    labels: { confirm: "Delete", cancel: "Cancel" },
    confirmProps: { color: "red" },
    styles: { inner: { padding: 16 } },
    onConfirm: async () => {
      try {
        await options.remove();
        options.onDeleted?.();
      } catch (error) {
        if (productsErrorCode(error) === "INVENTORY_PRODUCT_DELETE_BLOCKED") {
          openBlockedDialog({
            title: "Can't delete this product",
            message:
              "It isn't a never-published draft, or it has stock movements, orders or reviews.",
          });
        }
      }
    },
  });
}
