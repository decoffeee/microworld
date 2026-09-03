"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { ModuleErrorBoundary } from "@peppermint/admin";
import { Anchor } from "@peppermint/ui";

import { BitColumns, Delta, StatTile, StatTiles } from "@/components";
import { getApiErrorMessage } from "@/lib/api";
import { formatCompact, formatCount, formatSigned } from "@/lib/format";

import {
  ItemList,
  PressSocial,
  StoryFailure,
  StoryHeader,
  StoryLoading,
  StoryNotFound,
  StorySignals,
  StorySources,
} from "./components";
import { useStory } from "../../stories.hooks";
import { isNotFound } from "../../stories.utils";
import type { StoryBoardProps } from "./story-view.types";

import classes from "../../stories.module.css";

/**
 * One story.
 *
 * **The question:** how is this story moving, who is telling it, and what are
 * the items underneath?
 *
 * A reading surface, not an admin shell: there is no table chrome, no bulk bar
 * and no create button, because a story is made by the machine and the only
 * things a person does here are rename it and correct individual items.
 *
 * The regions answer the question in order — how it is moving (the strip and
 * the two charts), who is telling it (the sources, where the syndication shows),
 * what the machine noticed (the signals), and then every document underneath so
 * the figures above can be checked rather than trusted.
 *
 * ### Output contract
 *
 * Loading, not-found and request-failed are page-level, because the header, the
 * strip and the charts all come from one read. The items have their own loading
 * and failed states and do not take the page down with them: everything above is
 * already on screen and still true.
 */
export function ModuleStoryView() {
  const { id } = useParams<{ id: string }>();
  const story = useStory(id);

  if (story.isPending) return <StoryLoading />;

  if (story.isError) {
    return isNotFound(story.error) ? (
      <StoryNotFound />
    ) : (
      <StoryFailure
        message={getApiErrorMessage(story.error)}
        onRetry={() => void story.refetch()}
      />
    );
  }

  return (
    <ModuleErrorBoundary moduleName="stories" resetKeys={[id]}>
      <StoryBoard story={story.data} />
    </ModuleErrorBoundary>
  );
}

function StoryBoard({ story }: StoryBoardProps) {
  const negative = story.net.value < 0;

  return (
    <div className={classes.page}>
      <Anchor className={classes.back} component={Link} fz="xs" href="/stories">
        ← Stories
      </Anchor>

      <StoryHeader story={story} />

      <StatTiles columns={5}>
        <StatTile
          label="Net sentiment"
          note={
            <span className={negative ? classes.bad : undefined}>
              <Delta
                bad={story.net.deltaPoints < 0}
                unit=" pts"
                value={story.net.deltaPoints}
              />{" "}
              over {story.net.deltaDays} days
            </span>
          }
          value={
            <span className={negative ? classes.bad : undefined}>
              {formatSigned(story.net.value)}
            </span>
          }
        />
        <StatTile
          label="Mentions · 24h"
          note={
            <Delta
              bad={story.tone === "negative" && story.velocityPct > 0}
              unit="%"
              value={story.velocityPct}
            />
          }
          value={formatCount(story.mentions24h)}
        />
        {/* The two numbers that must never be shown apart. */}
        <StatTile
          label="Independent items"
          note={`of ${formatCount(story.items)} collected`}
          value={formatCount(story.independentItems)}
        />
        <StatTile
          label="Sources"
          note={`${formatCount(story.originals)} reporting first-hand`}
          value={formatCount(story.sources)}
        />
        <StatTile
          label="Reach"
          note={story.reach === null ? "no source reports one" : "deduplicated"}
          value={story.reach === null ? "—" : formatCompact(story.reach)}
        />
      </StatTiles>

      <div className={classes.row}>
        <BitColumns days={story.daily} />
        <PressSocial divergence={story.divergence} />
      </div>

      <div className={classes.row}>
        <StorySources
          items={story.items}
          originals={story.originals}
          sources={story.topSources}
        />
        <StorySignals signals={story.signals} />
      </div>

      <ItemList story={story} />
    </div>
  );
}

export default ModuleStoryView;
