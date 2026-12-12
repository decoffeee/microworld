import { Text, modals } from "@peppermint/ui";

/**
 * Every taxonomy delete is permanent, and the menus put Delete one click away
 * from the moves and edits, so each one confirms first. A row still in use is
 * refused by the server after the confirm, and that refusal keeps its own
 * dialogue (`openDeleteBlockedDialog`) naming what to detach.
 *
 * The padding is restored through `styles.inner`: the shared theme renders
 * modal bodies edge-to-edge (CLAUDE.md → Styling → Modals).
 */
export function openConfirmTaxonomyDelete({
  resource,
  name,
  onConfirm,
}: {
  resource: string;
  name: string;
  onConfirm: () => void;
}) {
  modals.openConfirmModal({
    title: `Delete ${resource.toLowerCase()} “${name}”?`,
    children: <Text size="sm">This cannot be undone.</Text>,
    labels: { confirm: "Delete", cancel: "Cancel" },
    confirmProps: { color: "red" },
    styles: { inner: { padding: 16 } },
    onConfirm,
  });
}
