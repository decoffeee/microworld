"use client";

import { ActionIcon, Button, Group, Menu, Tooltip } from "@peppermint/ui";
import {
  ArrowDownIcon,
  ArrowLeftIcon,
  ArrowRightIcon,
  ArrowUpIcon,
  DotsThreeVerticalIcon,
  PencilSimpleIcon,
  PlusIcon,
  TrashIcon,
} from "@peppermint/ui/icons";

import { MAX_CATEGORY_DEPTH } from "../../taxonomy.utils";
import type { CategoryActionsProps } from "./CategoryActions.types";

/**
 * A category's controls. The same set appears everywhere a category does:
 * Edit, Add inside, and a menu holding the moves and the delete.
 *
 * - **Add inside does not exist at depth 3.** The rule is shown by the missing
 *   control, not by a request that comes back with a 400 (AI.md, risk 9).
 * - **Delete does not exist for an admin.** §3 asks for the control to be
 *   absent, not disabled (risk 5).
 * - **The moves are labelled by direction on screen.** Cards in a carousel or
 *   grid move left and right; rows in a list move up and down. Either way the
 *   request is the same two-field PATCH (risk 7).
 */
export function CategoryActions({
  node,
  siblings,
  handlers,
  variant,
  axis,
}: CategoryActionsProps) {
  const canNest = node.depth < MAX_CATEGORY_DEPTH;

  return (
    <Group gap={variant === "buttons" ? "xs" : 2} wrap="nowrap">
      {variant === "buttons" ? (
        <LabelledActions canNest={canNest} {...{ node, handlers }} />
      ) : (
        <IconActions canNest={canNest} {...{ node, handlers }} />
      )}
      <MoreMenu {...{ node, siblings, handlers, variant, axis }} />
    </Group>
  );
}

type PrimaryProps = Pick<CategoryActionsProps, "node" | "handlers"> & {
  canNest: boolean;
};

function LabelledActions({ node, handlers, canNest }: PrimaryProps) {
  return (
    <>
      <Button
        leftSection={<PencilSimpleIcon aria-hidden size={14} />}
        onClick={() => handlers.onEdit(node)}
        size="xs"
        variant="default"
      >
        Edit
      </Button>
      {canNest ? (
        <Button
          leftSection={<PlusIcon aria-hidden size={14} />}
          onClick={() => handlers.onAddChild(node)}
          size="xs"
          variant="default"
        >
          Add inside
        </Button>
      ) : null}
    </>
  );
}

function IconActions({ node, handlers, canNest }: PrimaryProps) {
  return (
    <>
      <Tooltip label="Edit" withArrow>
        <ActionIcon
          aria-label={`Edit ${node.name}`}
          color="gray"
          onClick={() => handlers.onEdit(node)}
          size="sm"
          variant="subtle"
        >
          <PencilSimpleIcon aria-hidden size={14} />
        </ActionIcon>
      </Tooltip>
      {canNest ? (
        <Tooltip label="Add a category inside" withArrow>
          <ActionIcon
            aria-label={`Add a category inside ${node.name}`}
            color="gray"
            onClick={() => handlers.onAddChild(node)}
            size="sm"
            variant="subtle"
          >
            <PlusIcon aria-hidden size={14} />
          </ActionIcon>
        </Tooltip>
      ) : null}
    </>
  );
}

function MoreMenu({
  node,
  siblings,
  handlers,
  variant,
  axis,
}: CategoryActionsProps) {
  const index = siblings.findIndex((sibling) => sibling.id === node.id);
  const isFirst = index <= 0;
  const isLast = index === -1 || index === siblings.length - 1;
  const horizontal = axis === "horizontal";
  const EarlierIcon = horizontal ? ArrowLeftIcon : ArrowUpIcon;
  const LaterIcon = horizontal ? ArrowRightIcon : ArrowDownIcon;

  return (
    <Menu position="bottom-end" shadow="sm" withinPortal>
      <Menu.Target>
        <ActionIcon
          aria-label={`More actions for ${node.name}`}
          color="gray"
          size={variant === "buttons" ? "input-xs" : "sm"}
          variant={variant === "buttons" ? "default" : "subtle"}
        >
          <DotsThreeVerticalIcon aria-hidden size={14} />
        </ActionIcon>
      </Menu.Target>

      <Menu.Dropdown>
        <Menu.Label>Order</Menu.Label>
        <Menu.Item
          disabled={isFirst || handlers.movePending}
          leftSection={<EarlierIcon aria-hidden size={14} />}
          onClick={() => handlers.onMove(siblings, node, "up")}
        >
          {horizontal ? "Move left" : "Move up"}
        </Menu.Item>
        <Menu.Item
          disabled={isLast || handlers.movePending}
          leftSection={<LaterIcon aria-hidden size={14} />}
          onClick={() => handlers.onMove(siblings, node, "down")}
        >
          {horizontal ? "Move right" : "Move down"}
        </Menu.Item>

        {handlers.canDelete ? (
          <>
            <Menu.Divider />
            <Menu.Item
              color="red"
              leftSection={<TrashIcon aria-hidden size={14} />}
              onClick={() => handlers.onDelete(node)}
            >
              Delete
            </Menu.Item>
          </>
        ) : null}
      </Menu.Dropdown>
    </Menu>
  );
}
