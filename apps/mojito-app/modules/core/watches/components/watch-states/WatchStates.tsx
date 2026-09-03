"use client";

import Link from "next/link";
import {
  Anchor,
  Button,
  Group,
  Skeleton,
  Stack,
  VisuallyHidden,
} from "@peppermint/ui";
import { ArrowClockwiseIcon, WarningIcon } from "@peppermint/ui/icons";

import { Caption } from "@/components";

import type { WatchFailureProps } from "./WatchStates.types";

import classes from "../../watches.module.css";

/**
 * The three unhappy states a single watch can be in, shared by the view page and
 * the edit page so both answer them the same way.
 *
 * Not-found and request-failed are deliberately different pages. A watch that
 * does not exist gets a way back to the list; a request that failed gets a
 * retry. Offering "try again" on something that will never exist is the worse
 * of the two mistakes, so an error that is neither is treated as a failure.
 */

/** The page's shape, before any of it has arrived. */
export function WatchLoading() {
  return (
    <div className={classes.page}>
      {/* The heading is in every state, including this one — the name is not
          known yet, so the noun is. */}
      <VisuallyHidden component="h1">Watch</VisuallyHidden>
      <Stack aria-busy aria-label="Loading the watch" gap="xl" role="status">
        <Stack gap="xs">
          <Skeleton height={26} width="40%" />
          <Skeleton height={10} width="25%" />
        </Stack>
        <Group gap="sm" grow wrap="nowrap">
          {Array.from({ length: 5 }, (_, index) => (
            <Skeleton height={82} key={index} radius="lg" />
          ))}
        </Group>
        <Skeleton height={180} />
      </Stack>
    </div>
  );
}

export function WatchNotFound() {
  return (
    <div className={classes.page}>
      <Stack align="flex-start" className={classes.notice} gap="sm">
        <h1 className={classes.title}>No watch with that id</h1>
        <Caption>
          It may have been renamed to a different address, or the link is old.
          Every watch, archived ones included, is on the list.
        </Caption>
        <Anchor component={Link} fz="sm" href="/watches">
          Back to watches
        </Anchor>
      </Stack>
    </div>
  );
}

export function WatchFailure({ message, onRetry }: WatchFailureProps) {
  return (
    <div className={classes.page}>
      <Stack
        align="flex-start"
        className={classes.notice}
        gap="sm"
        role="alert"
      >
        <Group gap="xs" wrap="nowrap">
          <WarningIcon aria-label="Failed" className={classes.bad} size={16} />
          <h1 className={classes.title}>Couldn&rsquo;t load this watch.</h1>
        </Group>
        <Caption>{message}</Caption>
        <Group gap="xs">
          <Button
            leftSection={<ArrowClockwiseIcon aria-hidden size={12} />}
            onClick={onRetry}
            size="compact-sm"
            variant="outline"
          >
            Try again
          </Button>
          <Anchor component={Link} fz="sm" href="/watches">
            Back to watches
          </Anchor>
        </Group>
      </Stack>
    </div>
  );
}
