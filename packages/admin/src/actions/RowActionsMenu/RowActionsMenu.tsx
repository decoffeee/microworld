"use client";

import { ActionIcon, Box, Button, Menu, Tooltip } from "@peppermint/ui";
import { CaretDownIcon, DotsThreeVerticalIcon } from "@peppermint/ui/icons";

import type { RowAction, RowActionsMenuProps } from "./RowActionsMenu.types.js";

function resolve<T, V>(value: V | ((record: T) => V), record: T): V {
  return typeof value === "function"
    ? (value as (record: T) => V)(record)
    : value;
}

/**
 * The per-row action menu — one interaction shared by every table in the app.
 *
 * Config in, menu out. The point of centralising it is not the markup but the
 * two rules it enforces on every caller at once:
 *
 * 1. **Hidden beats disabled.** An action the operator cannot take is removed,
 *    not greyed. A greyed row action invites a click, teaches nothing, and in a
 *    system where probing a control is itself an audited act, offering it at all
 *    is a leak.
 * 2. **Destructive is last and separated.** Anything irreversible sits below a
 *    divider at the end of the menu in red, so the pointer has to travel to
 *    reach it.
 *
 * The menu renders nothing at all when every action is hidden for this row —
 * an empty dots button is a promise the row cannot keep.
 *
 * The trigger is a dots icon in a table, where the column of identical buttons
 * teaches what it is and a repeated word would be noise. Outside one — on a
 * card, in a detail panel — pass `triggerLabel` for a labelled button instead:
 * a lone dots icon in open space is a control the operator has to guess at.
 */
export function RowActionsMenu<T>({
  record,
  actions,
  ariaLabel = "Row actions",
  triggerLabel,
  linkComponent,
}: RowActionsMenuProps<T>) {
  const visible = actions.filter((action) => !action.hidden?.(record));

  if (visible.length === 0) return null;

  const ordinary = visible.filter((action) => !action.destructive);
  const destructive = visible.filter((action) => action.destructive);

  // Aliased to a capitalised binding so it can be used as JSX below. See the
  // note in admin-shell-nav.tsx: `renderRoot` sidesteps Mantine's polymorphic
  // `component` inference, which cannot resolve a variable `ElementType`.
  const LinkComponent = linkComponent ?? "a";

  const renderItem = (action: RowAction<T>) => {
    const isDisabled = action.disabled?.(record) ?? false;
    const label = resolve(action.label, record);
    const href = action.href ? resolve(action.href, record) : undefined;
    const asLink = Boolean(href) && !isDisabled;

    const element = (
      <Menu.Item
        key={action.key}
        color={action.destructive ? "red" : undefined}
        disabled={isDisabled}
        leftSection={action.icon}
        onClick={
          action.onClick && !isDisabled
            ? () => action.onClick?.(record)
            : undefined
        }
        renderRoot={
          asLink
            ? (props) => <LinkComponent {...props} href={href} />
            : undefined
        }
      >
        {label}
      </Menu.Item>
    );

    // A disabled entry has to say why. Mantine strips pointer events from a
    // disabled item, so the tooltip hangs off a wrapper that still receives
    // them.
    if (isDisabled && action.disabledReason) {
      return (
        <Tooltip
          key={action.key}
          label={action.disabledReason}
          position="left"
          withArrow
        >
          <Box>{element}</Box>
        </Tooltip>
      );
    }

    return element;
  };

  return (
    <Menu position="bottom-end" shadow="md" withinPortal>
      <Menu.Target>
        {triggerLabel ? (
          <Button
            aria-label={ariaLabel}
            onClick={(event) => event.stopPropagation()}
            rightSection={<CaretDownIcon size={12} />}
            size="xs"
            variant="default"
          >
            {triggerLabel}
          </Button>
        ) : (
          <ActionIcon
            aria-label={ariaLabel}
            color="gray"
            onClick={(event) => event.stopPropagation()}
            size="sm"
            variant="subtle"
          >
            <DotsThreeVerticalIcon size={16} />
          </ActionIcon>
        )}
      </Menu.Target>
      <Menu.Dropdown>
        {ordinary.map(renderItem)}
        {ordinary.length > 0 && destructive.length > 0 ? (
          <Menu.Divider />
        ) : null}
        {destructive.map(renderItem)}
      </Menu.Dropdown>
    </Menu>
  );
}
