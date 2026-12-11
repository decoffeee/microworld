"use client";

import { ActionIcon, Group, Menu, Tooltip } from "@peppermint/ui";
import {
  ArrowDownIcon,
  ArrowUpIcon,
  DotsThreeVerticalIcon,
  PencilSimpleIcon,
  PlusIcon,
  TrashIcon,
} from "@peppermint/ui/icons";

import { MAX_CATEGORY_DEPTH } from "../../taxonomy.utils";
import type { CategoryActionsProps } from "./CategoryActions.types";

/**
 * A category's controls, at the end of its row in the tree. The same set
 * appears at every level: Edit, Add inside, and a menu holding the moves and
 * the delete.
 *
 * - **Add inside does not exist at depth 3.** The rule is shown by the missing
 *   control, not by a request that comes back with a 400 (AI.md, risk 9).
 * - **Delete does not exist for an admin.** §3 asks for the control to be
 *   absent, not disabled (risk 5).
 * - **A move is one place up or down among siblings**, and the request is the
 *   two-field PATCH (risk 7).
 */
export function CategoryActions({
  node,
  siblings,
  handlers,
}: CategoryActionsProps) {
  const canNest = node.depth < MAX_CATEGORY_DEPTH;

  return (
    <Group gap={2} wrap="nowrap">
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
      <MoreMenu handlers={handlers} node={node} siblings={siblings} />
    </Group>
  );
}

function MoreMenu({ node, siblings, handlers }: CategoryActionsProps) {
  const index = siblings.findIndex((sibling) => sibling.id === node.id);
  const isFirst = index <= 0;
  const isLast = index === -1 || index === siblings.length - 1;

  return (
    <Menu position="bottom-end" shadow="sm" withinPortal>
      <Menu.Target>
        <ActionIcon
          aria-label={`More actions for ${node.name}`}
          color="gray"
          size="sm"
          variant="subtle"
        >
          <DotsThreeVerticalIcon aria-hidden size={14} />
        </ActionIcon>
      </Menu.Target>

      <Menu.Dropdown>
        <Menu.Label>Order</Menu.Label>
        <Menu.Item
          disabled={isFirst || handlers.movePending}
          leftSection={<ArrowUpIcon aria-hidden size={14} />}
          onClick={() => handlers.onMove(siblings, node, "up")}
        >
          Move up
        </Menu.Item>
        <Menu.Item
          disabled={isLast || handlers.movePending}
          leftSection={<ArrowDownIcon aria-hidden size={14} />}
          onClick={() => handlers.onMove(siblings, node, "down")}
        >
          Move down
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
