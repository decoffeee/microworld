"use client";

import Link from "next/link";
import { useState } from "react";
import { ActionIcon, Anchor, TextInput, Tooltip } from "@peppermint/ui";
import { CheckIcon, PencilSimpleIcon, XIcon } from "@peppermint/ui/icons";

import { Eyebrow, Pill } from "@/components";
import { formatRelative } from "@/lib/format";
import { TONE_LABEL } from "@/modules/core/_shared/labels";

import { STORY_TONES } from "../../../../stories.constants";
import { useRenameStory } from "../../../../stories.hooks";
import type { StoryHeaderProps } from "./StoryHeader.types";

import classes from "./StoryHeader.module.css";
import page from "../../../../stories.module.css";

const ICON_SIZE = 15;

/**
 * The story's identity, and the one thing a person may change about it.
 *
 * The machine names a story from its first headline. That is usually adequate
 * and sometimes wrong, and a story nobody can name is a story nobody refers to
 * in a meeting — so renaming is inline, on the title itself, rather than behind
 * a settings page for a single field.
 *
 * Enter saves, Escape cancels, and the input takes focus the moment it opens.
 * A rename is safe and reversible, so it gets no confirmation: friction belongs
 * where being wrong is expensive (DESIGN.md 1.5).
 *
 * The status pill carries the live dot only when the story is live, and the
 * tone is a word beside it — never the pill's colour, which says how much the
 * story is moving and not whether the news is good.
 */
export function StoryHeader({ story }: StoryHeaderProps) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(story.name);
  const rename = useRenameStory(story.id);

  const open = () => {
    setDraft(story.name);
    setEditing(true);
  };

  const save = () => {
    const next = draft.trim();
    if (next.length === 0 || next === story.name) {
      setEditing(false);
      return;
    }
    rename.mutate(next, { onSuccess: () => setEditing(false) });
  };

  return (
    <header className={page.header}>
      {editing ? (
        <form
          className={classes.form}
          onSubmit={(event) => {
            event.preventDefault();
            save();
          }}
        >
          <TextInput
            aria-label="Story name"
            autoFocus
            classNames={{ input: classes.input }}
            disabled={rename.isPending}
            flex={1}
            onChange={(event) => setDraft(event.currentTarget.value)}
            onKeyDown={(event) => {
              if (event.key === "Escape") setEditing(false);
            }}
            size="md"
            value={draft}
          />
          <ActionIcon
            aria-label="Save the name"
            loading={rename.isPending}
            type="submit"
            variant="subtle"
          >
            <CheckIcon size={ICON_SIZE} />
          </ActionIcon>
          <ActionIcon
            aria-label="Cancel"
            onClick={() => setEditing(false)}
            variant="subtle"
          >
            <XIcon size={ICON_SIZE} />
          </ActionIcon>
        </form>
      ) : (
        <div className={page.titleRow}>
          <h1 className={page.title}>{story.name}</h1>
          <Tooltip label="Rename this story" position="right" withArrow>
            <ActionIcon
              aria-label="Rename this story"
              onClick={open}
              variant="subtle"
            >
              <PencilSimpleIcon size={ICON_SIZE} />
            </ActionIcon>
          </Tooltip>
        </div>
      )}

      <div className={classes.meta}>
        <Pill live={story.status === "live"}>
          {STORY_TONES[story.status].label}
        </Pill>
        <Eyebrow>{TONE_LABEL[story.tone]}</Eyebrow>
        <Eyebrow>·</Eyebrow>
        <Anchor component={Link} fz="xs" href={`/watches/${story.watchId}`}>
          {story.watchName}
        </Anchor>
        <Eyebrow>
          · first seen {formatRelative(story.firstSeenAt)} · last seen{" "}
          {formatRelative(story.lastSeenAt)}
        </Eyebrow>
      </div>
    </header>
  );
}
