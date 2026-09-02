"use client";

import { Group, Tooltip } from "@peppermint/ui";

import { RANGE_DISABLED_REASON, RANGE_OPTIONS } from "../../brief.constants";
import { formatClock, formatEdition } from "../../brief.utils";
import { Pill } from "../pill";

import board from "../../brief.module.css";
import type { BoardControlsProps } from "./BoardControls.types";

/**
 * The row above the board: what is live, what it is about, which window, and
 * which edition.
 *
 * The range is a group of pills with one pressed. Only `30d` is served today,
 * so the other two are inert but still focusable, each under a tooltip that
 * says why — a control that vanishes explains nothing, and one that looks
 * clickable and does nothing explains less. The tooltip opens on focus as well
 * as hover, which is the reason the pill uses `aria-disabled` and not
 * `disabled`.
 */
export function BoardControls({
  meta,
  range,
  onRangeChange,
}: BoardControlsProps) {
  return (
    <div className={board.controls}>
      <Group gap="xs" wrap="wrap">
        <Pill live>Live · to {formatClock(meta.collectedTo)}</Pill>
        <Pill>{meta.subject}</Pill>
        <Group aria-label="Window" gap="xs" role="group" wrap="nowrap">
          {RANGE_OPTIONS.map((option) => {
            const active = option.value === range;
            const served = option.value === "30d";
            const pill = (
              <Pill
                active={active}
                disabled={!served}
                onClick={() => onRangeChange(option.value)}
              >
                {option.label}
              </Pill>
            );
            return served ? (
              <span key={option.value}>{pill}</span>
            ) : (
              <Tooltip key={option.value} label={RANGE_DISABLED_REASON}>
                <span>{pill}</span>
              </Tooltip>
            );
          })}
        </Group>
      </Group>
      <span className={board.eyebrow}>
        {formatEdition(meta.editionAt)} · edition {formatClock(meta.editionAt)}
      </span>
    </div>
  );
}
