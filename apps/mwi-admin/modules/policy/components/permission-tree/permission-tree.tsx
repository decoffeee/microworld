"use client";

import { useMemo, useRef, useState } from "react";

import { StatusBadge } from "@peppermint/admin";
import { Badge, Box, Stack, Text, UnstyledButton } from "@peppermint/ui";
import {
  CaretDownIcon,
  CaretRightIcon,
  FolderIcon,
  KeyIcon,
  WarningIcon,
} from "@peppermint/ui/icons";

import { requiresSuperadmin } from "@/lib/superadmin";

import { RISK_TONES } from "../../policy.constants";
import classes from "./permission-tree.module.css";
import type {
  FlatTreeItem,
  PermissionTreeProps,
} from "./permission-tree.types";
import { categoryId, flattenTree } from "./permission-tree.utils";

/**
 * The applications-and-categories-and-permissions tree — the primary surface
 * of `/policy` (`policy_engine` §"Interaction model").
 *
 * ## A real `role="tree"`, not a decorative one
 *
 * The dispatch brief is explicit that reaching for `role="tree"` obliges the
 * full keyboard contract, not a click-only widget with an ARIA label pasted
 * on. So: `ArrowDown`/`ArrowUp` move focus one visible item at a time,
 * `ArrowRight` expands a collapsed category or steps into its first child,
 * `ArrowLeft` collapses an expanded category or steps out to a permission's
 * parent, `Home`/`End` jump to the first/last visible item, `Enter`/`Space`
 * activates (opens a permission, toggles a category), and exactly one item
 * carries `tabIndex={0}` at a time (roving tabindex) — the rest are `-1`, so
 * `Tab` leaves the tree in one hop rather than stopping at every row.
 *
 * `permission-tree.utils.ts`'s `flattenTree` is the one function both the
 * rendering below and the keyboard handler read from, so the two can never
 * disagree about what "next" means.
 *
 * ## Two levels are interactive; the app heading is not
 *
 * The app name is a plain grouping label — **selecting an app happens in the
 * rail**, not here (`policy_engine_flows.md` step 3) — so only **category**
 * and **permission** are `treeitem`s. A category is `role="group"`'s parent;
 * its permissions sit inside that group, exactly the ARIA tree pattern.
 *
 * ## The node content, left to right
 *
 * `key` (`KeyIcon`) → `label` → `operation` → `risk_level` (`WarningIcon`,
 * `critical` → red, `high` → ink, `medium`/`low` → gray — `policy_engine`
 * §"Columns / node content") → `is_sensitive` → **SA** (the
 * `lib/superadmin.ts` join — see `docs/AI.md`) → dependency count.
 *
 * Activating a permission calls `onActivate`, owned by the caller
 * (`policy.tsx` pushes `/policy/<permissionKey>` — the raw dotted key, never
 * escaped).
 *
 * ### Output contract
 *
 * Renders nothing for an empty `apps` array — loading, empty-registry, and
 * request-failed are the caller's (`policy.tsx`). Permission-denied is N/A:
 * any `is_staff` session may read this screen. Read-only is the whole tree —
 * there is no write path anywhere in this module.
 */
export function PermissionTree({ apps, onActivate }: PermissionTreeProps) {
  const [collapsed, setCollapsed] = useState<ReadonlySet<string>>(
    () => new Set(),
  );
  const [focusedId, setFocusedId] = useState<string | null>(null);
  const itemRefs = useRef(new Map<string, HTMLElement>());

  const flat = useMemo(() => flattenTree(apps, collapsed), [apps, collapsed]);
  // One lookup, built once per `flat` change, rather than an `Array.findIndex`
  // scan per rendered row — the same data, read differently by rendering and
  // by the keyboard handler.
  const flatIndex = useMemo(
    () => new Map(flat.map((item, index) => [item.id, index])),
    [flat],
  );
  const activeId =
    focusedId && flat.some((item) => item.id === focusedId)
      ? focusedId
      : (flat[0]?.id ?? null);

  function focusItem(id: string) {
    setFocusedId(id);
    itemRefs.current.get(id)?.focus();
  }

  function toggle(id: string) {
    setCollapsed((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function handleKeyDown(
    event: React.KeyboardEvent,
    index: number,
    item: FlatTreeItem,
  ) {
    switch (event.key) {
      case "ArrowDown": {
        event.preventDefault();
        const next = flat[Math.min(index + 1, flat.length - 1)];
        if (next) focusItem(next.id);
        return;
      }
      case "ArrowUp": {
        event.preventDefault();
        const prev = flat[Math.max(index - 1, 0)];
        if (prev) focusItem(prev.id);
        return;
      }
      case "Home": {
        event.preventDefault();
        if (flat[0]) focusItem(flat[0].id);
        return;
      }
      case "End": {
        event.preventDefault();
        const last = flat[flat.length - 1];
        if (last) focusItem(last.id);
        return;
      }
      case "ArrowRight": {
        event.preventDefault();
        if (item.type === "category") {
          if (collapsed.has(item.id)) {
            toggle(item.id);
          } else {
            const child = flat[index + 1];
            if (child?.type === "permission" && child.categoryId === item.id) {
              focusItem(child.id);
            }
          }
        }
        return;
      }
      case "ArrowLeft": {
        event.preventDefault();
        if (item.type === "category" && !collapsed.has(item.id)) {
          toggle(item.id);
        } else if (item.type === "permission") {
          focusItem(item.categoryId);
        }
        return;
      }
      case "Enter":
      case " ": {
        event.preventDefault();
        if (item.type === "permission") onActivate(item.node.key);
        else toggle(item.id);
        return;
      }
      default:
        return;
    }
  }

  if (apps.length === 0) return null;

  return (
    <Stack aria-label="Permission tree" gap="lg" role="tree">
      {apps.map((app) => (
        <Stack gap={2} key={app.app}>
          <Text c="dimmed" fw={600} size="xs" tt="uppercase">
            {app.app}
          </Text>

          {app.groups.map((group) => {
            const id = categoryId(app.app, group.key);
            const index = flatIndex.get(id) ?? -1;
            const expanded = !collapsed.has(id);

            return (
              <Box key={id}>
                <UnstyledButton
                  aria-expanded={expanded}
                  className={classes.row}
                  onClick={() => toggle(id)}
                  onFocus={() => setFocusedId(id)}
                  onKeyDown={(event) =>
                    handleKeyDown(event, index, {
                      type: "category",
                      id,
                      appKey: app.app,
                      group,
                    })
                  }
                  ref={(element) => {
                    if (element) itemRefs.current.set(id, element);
                    else itemRefs.current.delete(id);
                  }}
                  role="treeitem"
                  tabIndex={activeId === id ? 0 : -1}
                >
                  {expanded ? (
                    <CaretDownIcon aria-hidden size={12} />
                  ) : (
                    <CaretRightIcon aria-hidden size={12} />
                  )}
                  <FolderIcon aria-hidden size={13} />
                  <Text fw={600} fz="xs">
                    {group.label}
                  </Text>
                  <Text c="dimmed" fz="xs">
                    {group.permissions.length}
                  </Text>
                </UnstyledButton>

                {expanded ? (
                  <Stack gap={0} role="group">
                    {group.permissions.map((node) => {
                      const permId = `permission:${node.key}`;
                      const permIndex = flatIndex.get(permId) ?? -1;
                      return (
                        <PermissionRow
                          activeId={activeId}
                          index={permIndex}
                          itemRefs={itemRefs}
                          key={node.key}
                          node={node}
                          onActivate={onActivate}
                          onFocus={setFocusedId}
                          onKeyDown={handleKeyDown}
                          parentId={id}
                        />
                      );
                    })}
                  </Stack>
                ) : null}
              </Box>
            );
          })}
        </Stack>
      ))}
    </Stack>
  );
}

function PermissionRow({
  node,
  parentId,
  index,
  activeId,
  itemRefs,
  onActivate,
  onFocus,
  onKeyDown,
}: {
  node: PermissionTreeProps["apps"][number]["groups"][number]["permissions"][number];
  parentId: string;
  index: number;
  activeId: string | null;
  itemRefs: React.MutableRefObject<Map<string, HTMLElement>>;
  onActivate: (key: string) => void;
  onFocus: (id: string) => void;
  onKeyDown: (
    event: React.KeyboardEvent,
    index: number,
    item: FlatTreeItem,
  ) => void;
}) {
  const id = `permission:${node.key}`;
  const sa = requiresSuperadmin(node.key);

  return (
    <UnstyledButton
      aria-selected={activeId === id}
      className={[
        classes.row,
        classes.nested,
        !node.is_active ? classes.inactive : "",
      ]
        .filter(Boolean)
        .join(" ")}
      onClick={() => onActivate(node.key)}
      onFocus={() => onFocus(id)}
      onKeyDown={(event) =>
        onKeyDown(event, index, {
          type: "permission",
          id,
          categoryId: parentId,
          node,
        })
      }
      ref={(element) => {
        if (element) itemRefs.current.set(id, element);
        else itemRefs.current.delete(id);
      }}
      role="treeitem"
      tabIndex={activeId === id ? 0 : -1}
    >
      <KeyIcon aria-hidden size={12} />
      <Text ff="var(--font-mono)" fz="xs" truncate>
        {node.key}
      </Text>
      <Text c="dimmed" fz="xs">
        {node.operation}
      </Text>
      <StatusBadge tones={RISK_TONES} value={node.risk_level} />
      {node.is_sensitive ? (
        <Badge color="gray" size="xs" variant="outline">
          sensitive
        </Badge>
      ) : null}
      {sa ? (
        <Badge
          color="red"
          leftSection={<WarningIcon aria-hidden size={11} />}
          size="xs"
          title="Requires the superadmin authority tier — see lib/superadmin.ts"
          variant="light"
        >
          SA
        </Badge>
      ) : null}
      {node.is_deprecated ? (
        <Badge color="gray" size="xs" variant="outline">
          retired
        </Badge>
      ) : null}
      {node.dependencies.length > 0 ? (
        <Text c="dimmed" fz={10}>
          {node.dependencies.length} dep
          {node.dependencies.length === 1 ? "" : "s"}
        </Text>
      ) : null}
    </UnstyledButton>
  );
}
