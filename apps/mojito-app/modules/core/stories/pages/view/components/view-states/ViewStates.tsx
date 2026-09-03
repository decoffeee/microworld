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

import type { StoryFailureProps } from "./ViewStates.types";

import classes from "../../../../stories.module.css";

/**
 * The story page's three unhappy states.
 *
 * Not-found and request-failed are different pages on purpose: a story that does
 * not exist gets a way back to the list, and a request that failed gets a retry.
 * Offering "try again" on something that will never exist is the worse mistake.
 *
 * Each carries an `h1`, including the loading one — neither shell in this
 * package emits a heading element, and a page with no `h1` is a hole in the tree
 * for anyone navigating by headings.
 */
export function StoryLoading() {
  return (
    <div className={classes.page}>
      <VisuallyHidden component="h1">Story</VisuallyHidden>
      <Stack aria-busy aria-label="Loading the story" gap="xl" role="status">
        <Stack gap="xs">
          <Skeleton height={26} width="45%" />
          <Skeleton height={10} width="30%" />
        </Stack>
        <Group gap="sm" grow wrap="nowrap">
          {Array.from({ length: 5 }, (_, index) => (
            <Skeleton height={82} key={index} radius="lg" />
          ))}
        </Group>
        <Group align="flex-start" gap="xl" grow wrap="nowrap">
          <Skeleton height={200} />
          <Skeleton height={200} />
        </Group>
      </Stack>
    </div>
  );
}

export function StoryNotFound() {
  return (
    <div className={classes.page}>
      <Stack align="flex-start" className={classes.notice} gap="sm">
        <h1 className={classes.title}>No story with that id</h1>
        <Caption>
          Stories are made and named by the machine, and one can be renamed —
          but the address never changes. The link is probably old.
        </Caption>
        <Anchor component={Link} fz="sm" href="/stories">
          Back to stories
        </Anchor>
      </Stack>
    </div>
  );
}

export function StoryFailure({ message, onRetry }: StoryFailureProps) {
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
          <h1 className={classes.title}>Couldn&rsquo;t load this story.</h1>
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
          <Anchor component={Link} fz="sm" href="/stories">
            Back to stories
          </Anchor>
        </Group>
      </Stack>
    </div>
  );
}
