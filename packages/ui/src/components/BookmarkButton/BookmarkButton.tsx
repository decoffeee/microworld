"use client";

import { useState } from "react";
import { ActionIcon, Tooltip } from "@mantine/core";

import { BookmarkSimpleIcon } from "../../icons/index.js";
import type { BookmarkButtonProps } from "./BookmarkButton.types.js";

/**
 * PROVISIONAL. The toggle is real; the storage is not.
 *
 * Left uncontrolled, the flag lives in component state and dies with the page —
 * deliberately, rather than reaching for `localStorage` and inventing a
 * persistence contract that the eventual bookmarks feature would have to
 * honour. An app that already has somewhere to put bookmarks drives it through
 * `bookmarked` + `onToggle` and gets the finished behaviour today.
 */
export function BookmarkButton({
  id,
  label,
  bookmarked,
  defaultBookmarked = false,
  onToggle,
  addTooltip = "Bookmark",
  removeTooltip = "Remove bookmark",
}: BookmarkButtonProps) {
  const [internal, setInternal] = useState(defaultBookmarked);
  const isControlled = bookmarked !== undefined;
  const isOn = isControlled ? bookmarked : internal;

  const handleClick = () => {
    const next = !isOn;
    if (!isControlled) setInternal(next);
    onToggle?.({ id, label, bookmarked: next });
  };

  const tooltip = isOn ? removeTooltip : addTooltip;

  return (
    <Tooltip label={tooltip} position="bottom" withArrow>
      <ActionIcon
        aria-label={`${tooltip}: ${label}`}
        aria-pressed={isOn}
        color="gray"
        size="md"
        variant="subtle"
        onClick={handleClick}
      >
        <BookmarkSimpleIcon size={16} weight={isOn ? "fill" : "regular"} />
      </ActionIcon>
    </Tooltip>
  );
}
