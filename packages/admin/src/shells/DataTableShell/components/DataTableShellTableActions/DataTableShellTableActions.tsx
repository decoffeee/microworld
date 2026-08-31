"use client";

import { useState, useCallback } from "react";
import { Button, Divider, Group, Paper, Text } from "@peppermint/ui";
import { useTableStore } from "../../../../wrappers/DataTableWrapper/index.js";
import { useDataTableShellContext } from "../../DataTableShell.context.js";
import type { DataTableShellTableActionsProps } from "../../DataTableShell.types.js";
import { EyeIcon, PencilIcon, TrashIcon, XIcon } from "@peppermint/ui/icons";

export function DataTableShellTableActions<T extends object>({
  idAccessor,
  basePath,
  sustained = false,
  linkComponent = "a",
  onEditClick,
  onDeleteClick,
  onReviewClick,
  disableEditButton = false,
  disableDeleteButton = false,
  disableReviewButton = false,
}: DataTableShellTableActionsProps<T>) {
  const [deleting, setDeleting] = useState(false);

  const { selectedRecords } = useDataTableShellContext<T>();

  const useTable = useTableStore();
  const setSelection = useTable((s) => s.setSelection);

  const clearSelection = useCallback(
    () => setSelection(new Set()),
    [setSelection],
  );

  // See admin-shell-nav.tsx: a capitalised local is what lets JSX treat a
  // variable `ElementType` as a component.
  const LinkComponent = linkComponent;

  const recordHref = useCallback(
    (record: T, suffix: string) => {
      const id = (record as Record<string, unknown>)[idAccessor];
      return `${basePath ?? ""}/${id}${suffix}`;
    },
    [basePath, idAccessor],
  );

  const handleDelete = useCallback(async () => {
    if (!onDeleteClick) return;
    const ids = selectedRecords.map(
      (r) => (r as Record<string, unknown>)[idAccessor] as string | number,
    );
    setDeleting(true);
    try {
      await onDeleteClick(ids);
      clearSelection();
    } catch {
      // Leave selection intact — caller is responsible for error notifications
    } finally {
      setDeleting(false);
    }
  }, [onDeleteClick, selectedRecords, idAccessor, clearSelection]);

  const single = selectedRecords.length === 1 ? selectedRecords[0] : undefined;

  const handleEdit = useCallback(() => {
    if (single && sustained && onEditClick) onEditClick(single);
  }, [single, sustained, onEditClick]);

  const handleReview = useCallback(() => {
    if (single && onReviewClick) onReviewClick(single);
  }, [single, onReviewClick]);

  /**
   * Edit and Review either call back or navigate. When they navigate they must
   * render as a real link — `renderRoot` gives the app's router component the
   * anchor, which keeps middle-click, hover-prefetch, and the operator's
   * filters and scroll position intact.
   */
  // A lever that goes nowhere is worse than no lever: with neither a callback
  // nor a `basePath` there is no destination, so the action is not rendered at
  // all rather than linking to a bare `/${id}`.
  const canReview = Boolean(onReviewClick ?? basePath);
  const canEdit = Boolean(
    (sustained && onEditClick ? onEditClick : null) ?? basePath,
  );

  const navProps = (record: T | undefined, suffix: string) =>
    record
      ? {
          renderRoot: (props: Record<string, unknown>) => (
            <LinkComponent {...props} href={recordHref(record, suffix)} />
          ),
        }
      : {};

  if (selectedRecords.length === 0) return null;

  const isSingle = selectedRecords.length === 1;

  return (
    <div suppressHydrationWarning>
      <Paper
        bg="dark.9"
        pos="absolute"
        bottom={12}
        left="50%"
        style={{ transform: "translateX(-50%)", zIndex: 10 }}
        withBorder
        shadow="md"
      >
        <Group gap={0} wrap="nowrap">
          <Text
            py="xs"
            pl="md"
            c="white"
            size="xs"
            style={{ whiteSpace: "nowrap" }}
          >
            {selectedRecords.length} selected
          </Text>

          <Divider mx="xs" opacity={0.15} orientation="vertical" />

          {!disableReviewButton && canReview && (
            <Button
              leftSection={<EyeIcon size={13} aria-hidden />}
              size="xs"
              variant="subtle"
              color="gray"
              c="gray.3"
              opacity={isSingle && !deleting ? 1 : 0.45}
              style={{
                pointerEvents: isSingle && !deleting ? undefined : "none",
              }}
              aria-disabled={!isSingle || deleting}
              title={
                isSingle
                  ? "Review selected record"
                  : "Select only one record to review"
              }
              {...(onReviewClick ? {} : navProps(single, ""))}
              onClick={handleReview}
            >
              Review
            </Button>
          )}

          {!disableEditButton && canEdit && isSingle && (
            <Button
              leftSection={<PencilIcon size={13} aria-hidden />}
              size="xs"
              variant="subtle"
              c="blue.3"
              disabled={deleting}
              title="Edit selected record"
              {...(sustained && onEditClick ? {} : navProps(single, "/edit"))}
              onClick={handleEdit}
            >
              Edit
            </Button>
          )}

          {!disableDeleteButton && (
            <Button
              leftSection={<TrashIcon size={13} aria-hidden />}
              size="xs"
              variant="subtle"
              c="red.4"
              loading={deleting}
              onClick={handleDelete}
            >
              Delete
            </Button>
          )}

          <Button
            leftSection={<XIcon size={13} aria-hidden />}
            size="xs"
            variant="subtle"
            c="gray.3"
            disabled={deleting}
            onClick={clearSelection}
          >
            Clear
          </Button>
        </Group>
      </Paper>
    </div>
  );
}
