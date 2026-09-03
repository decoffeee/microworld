"use client";

import Link from "next/link";
import {
  rowActionsColumn,
  statusColumn,
  type DataTableShellColumn,
  type RowAction,
} from "@peppermint/admin";
import { Anchor } from "@peppermint/ui";
import {
  ArchiveIcon,
  ArrowSquareOutIcon,
  ClockCounterClockwiseIcon,
  ClockIcon,
  CopySimpleIcon,
  EyeIcon,
  GlobeSimpleIcon,
  LinkSimpleIcon,
  PauseIcon,
  PencilSimpleIcon,
  PlayIcon,
  StackIcon,
} from "@peppermint/ui/icons";

import { Caption, Eyebrow, Figure, Mono } from "@/components";
import { formatCount, formatDateRange, formatRelative } from "@/lib/format";

import { KIND_LABELS, WATCH_TONES } from "./watches.constants";
import type { Watch, WatchStatus } from "./watches.types";
import {
  quietHours,
  sourcesMissing,
  sourcesRatio,
  usageSummary,
} from "./watches.utils";

import classes from "./watches.module.css";

const ICON_SIZE = 14;

/**
 * The list's decision columns, left to right by scan priority.
 *
 * Derived from the operator's question — *what are we watching, is each one
 * still collecting, and what depends on it?* — not from the row's schema
 * (DESIGN.md Layer 2). Identity leads, then the load-bearing status, then the
 * three health facts that say whether the watch is doing its job, then what
 * would break if it stopped. Everything else is on the view page.
 *
 * **Every cell is the same height.** Two-line cells render into `.cell` and the
 * one-line ones keep the same box, so rows line up and the eye does not re-find
 * a column per row.
 *
 * **Red twice, in words both times.** A source that is not delivering and a
 * watch that has gone quiet are the only red things here, and each prints the
 * number beside the colour — "2 missing", "quiet 31h" — so the reading survives
 * a monochrome screen.
 */

/** What the operator can do to a row, and when. */
export interface WatchRowActions {
  onPause: (watch: Watch) => void;
  onResume: (watch: Watch) => void;
  onDuplicate: (watch: Watch) => void;
  onArchive: (watch: Watch) => void;
  onRestore: (watch: Watch) => void;
}

export function buildWatchColumns(
  actions: WatchRowActions,
): DataTableShellColumn<Watch>[] {
  return [
    {
      accessor: "name",
      title: "Watch",
      icon: EyeIcon,
      sortable: true,
      // A real anchor, not a row-level click handler, so middle-click, hover
      // preview and keyboard focus all keep working.
      render: (watch) => (
        <div className={classes.cell}>
          <Anchor
            component={Link}
            fz="xs"
            href={`/watches/${watch.id}`}
            lineClamp={2}
          >
            {watch.name}
          </Anchor>
          <Eyebrow>{kindLine(watch)}</Eyebrow>
        </div>
      ),
    },
    statusColumn<Watch, WatchStatus>({
      accessor: "status",
      tones: WATCH_TONES,
      // The tabs own status. A second control for the same field is two ways to
      // reach one answer, and they disagree the moment a tab is switched.
      filterable: false,
      width: 130,
    }),
    {
      accessor: "health.items7d",
      title: "Items · 7d",
      icon: StackIcon,
      sortable: true,
      width: 140,
      render: (watch) => (
        <div className={classes.cell}>
          <Figure className={classes.figure}>
            {formatCount(watch.health.items7d)}
          </Figure>
          <Caption>
            {formatCount(watch.health.independent7d)} independent
          </Caption>
        </div>
      ),
    },
    {
      accessor: "health.sourcesDelivering",
      title: "Sources",
      icon: GlobeSimpleIcon,
      width: 150,
      render: (watch) => {
        const missing = sourcesMissing(watch.health);
        return (
          <div className={classes.cell}>
            <Mono>{sourcesRatio(watch.health)}</Mono>
            {missing > 0 ? (
              <Caption className={classes.bad}>
                {formatCount(missing)} missing
              </Caption>
            ) : null}
          </div>
        );
      },
    },
    {
      accessor: "health.lastCollectedAt",
      title: "Collected",
      icon: ClockIcon,
      sortable: true,
      width: 150,
      render: (watch) => {
        const quiet = quietHours(watch);
        return (
          <div className={classes.cell}>
            <Mono>
              {watch.health.lastCollectedAt
                ? formatRelative(watch.health.lastCollectedAt)
                : "never"}
            </Mono>
            {quiet !== null ? (
              <Caption className={classes.bad}>quiet {quiet}h</Caption>
            ) : null}
          </div>
        );
      },
    },
    {
      accessor: "usage",
      title: "Used in",
      icon: LinkSimpleIcon,
      width: 210,
      render: (watch) => (
        <div className={classes.cell}>
          <Mono>{usageSummary(watch.usage)}</Mono>
        </div>
      ),
    },
    rowActionsColumn<Watch>({
      actions: watchRowActions(actions),
      linkComponent: Link,
      ariaLabel: "Watch actions",
    }),
  ];
}

/**
 * The row menu.
 *
 * Hidden beats disabled throughout: an archived watch cannot be edited, paused
 * or duplicated, and greying four items teaches nothing that removing them does
 * not. Archive is `destructive`, so the menu puts it last and below a divider —
 * the pointer has to travel to reach it (DESIGN.md 1.5).
 */
function watchRowActions(actions: WatchRowActions): RowAction<Watch>[] {
  const archived = (watch: Watch) => watch.status === "archived";

  return [
    {
      key: "open",
      label: "Open",
      icon: <ArrowSquareOutIcon size={ICON_SIZE} />,
      href: (watch) => `/watches/${watch.id}`,
    },
    {
      key: "edit",
      label: "Edit",
      icon: <PencilSimpleIcon size={ICON_SIZE} />,
      href: (watch) => `/watches/${watch.id}/edit`,
      hidden: archived,
    },
    // Pause and Resume are two items rather than one toggle: an item's glyph
    // has to agree with its word, and only one of the two is ever the act this
    // row can take.
    {
      key: "pause",
      label: "Pause",
      icon: <PauseIcon size={ICON_SIZE} />,
      hidden: (watch) => watch.status !== "active",
      onClick: actions.onPause,
    },
    {
      key: "resume",
      label: "Resume",
      icon: <PlayIcon size={ICON_SIZE} />,
      hidden: (watch) => watch.status !== "paused",
      onClick: actions.onResume,
    },
    {
      key: "duplicate",
      label: "Duplicate",
      icon: <CopySimpleIcon size={ICON_SIZE} />,
      hidden: archived,
      onClick: actions.onDuplicate,
    },
    {
      key: "restore",
      label: "Restore",
      icon: <ClockCounterClockwiseIcon size={ICON_SIZE} />,
      hidden: (watch) => !archived(watch),
      onClick: actions.onRestore,
    },
    {
      key: "archive",
      label: "Archive…",
      icon: <ArchiveIcon size={ICON_SIZE} />,
      destructive: true,
      hidden: archived,
      onClick: actions.onArchive,
    },
  ];
}

/** "Standing subject", or "Event · 12 Aug – 3 Sep". */
function kindLine(watch: Watch): string {
  if (watch.kind === "subject" || !watch.window) return KIND_LABELS.subject;
  return `Event · ${formatDateRange(watch.window.from, watch.window.to)}`;
}
