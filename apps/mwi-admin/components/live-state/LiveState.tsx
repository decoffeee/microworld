"use client";

import { StatusBadge, type StatusToneMap } from "@peppermint/admin";
import { Tooltip } from "@peppermint/ui";

import type {
  LiveStateInput,
  LiveStateProps,
  LiveStateValue,
} from "./LiveState.types";

/**
 * The word for where a hero slide or a collection stands with shoppers.
 *
 * Tones follow the app's convention (`products.constants.ts`): **ink** is "needs
 * your attention" (a draft), **gray** is settled, **red** is bad news — a record
 * the operator thinks is live that the storefront is not showing.
 */
export const LIVE_STATE_TONES: StatusToneMap<LiveStateValue> = {
  draft: { label: "Draft", color: "ink" },
  scheduled: { label: "Scheduled", color: "gray" },
  starting: { label: "Starting", color: "gray" },
  live: { label: "Live", color: "gray" },
  not_shown: { label: "Not shown", color: "red" },
  ended: { label: "Ended", color: "gray" },
};

/**
 * How long after `shows_from` a not-yet-live record reads "Starting" rather
 * than "Not shown": the server's `is_live` may predate the start, and
 * `useRefetchAtWindowEdges` re-reads it a couple of seconds after the edge.
 */
const START_GRACE_MS = 2 * 60 * 1_000;

/**
 * Derives the state from what the server computed.
 *
 * `is_live` is the server's; this only splits "not live" into *why* by reading
 * the window, and "live" into shown or not. "Ended" needs a `shows_until` in
 * the past — a published record with an open window that is still not live is
 * "Not shown", never a quiet gray "Ended".
 */
export function deriveLiveState(
  record: LiveStateInput,
  now: number = Date.now(),
): LiveStateValue {
  if (!record.is_published) return "draft";
  if (record.is_live) return record.visible === false ? "not_shown" : "live";
  if (record.shows_from && Date.parse(record.shows_from) > now) {
    return "scheduled";
  }
  if (record.shows_until && Date.parse(record.shows_until) <= now) {
    return "ended";
  }
  // The window has only just opened: a "not live" read before the start is
  // not news. Gray until the re-read settles it.
  if (
    record.shows_from &&
    now - Date.parse(record.shows_from) < START_GRACE_MS
  ) {
    return "starting";
  }
  // Published, inside its window (or with none), and still not live: the
  // server is not showing it for a reason the window does not explain.
  return "not_shown";
}

export function LiveState({ record, notShownReason }: LiveStateProps) {
  const state = deriveLiveState(record);
  const badge = <StatusBadge tones={LIVE_STATE_TONES} value={state} />;

  if (state !== "not_shown" || !notShownReason) return badge;

  return (
    <Tooltip label={notShownReason} multiline w={260} withArrow>
      <span>{badge}</span>
    </Tooltip>
  );
}
