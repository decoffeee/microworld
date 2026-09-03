"use client";

import { useState } from "react";
import { ModuleErrorBoundary } from "@peppermint/admin";
import { Stack, VisuallyHidden } from "@peppermint/ui";

import { BitColumns, SectionHeading } from "@/components";
import { getApiErrorMessage } from "@/lib/api";

import { DEFAULT_RANGE } from "./brief.constants";
import { useBrief } from "./brief.hooks";
import type { BriefRange, BriefSnapshot } from "./brief.types";
import {
  BoardControls,
  BoardEmpty,
  BoardFailure,
  BoardSkeleton,
  Calibration,
  DotHeatmap,
  DotHistogram,
  FreshnessLine,
  HeroFigure,
  HourlyColumns,
  ShareOfVoice,
  SignalBlock,
  StatStrip,
  StorySpine,
  TopSources,
} from "./components";

import classes from "./brief.module.css";

/**
 * The Brief — the admin's landing page.
 *
 * **The one question:** how is our subject doing this morning, and what is the
 * one thing to read first? The page answers it in that order: a net-sentiment
 * figure (the page anchor), the signal to read first (the second), then the
 * stories in one line each, then the statistics a reader who wants to argue
 * with the figure needs — volume, distribution, channels, share, rhythm,
 * sources, and how well the forecasts have held up.
 *
 * One read feeds the board. The range control is drawn but only `30d` is
 * served — see `BoardControls` — so the state it holds today is one value, kept
 * in `useState` rather than the URL until there is a second value to share.
 *
 * ### Output contract
 *
 * Loading, request-failed (with retry) and empty are page-level, owned by
 * `BoardStates`, because there is one request and no figure can arrive
 * without the others. Two regions can be empty on their own — no sources, no
 * resolved forecasts — and say so in place. Permission-denied is **N/A** — the
 * app has no roles; the route sits behind the auth gate in `admin-layout`.
 * Read-only, archived and conflicting-edits are **N/A**: the page mutates
 * nothing.
 */
export function ModuleBrief() {
  const [range, setRange] = useState<BriefRange>(DEFAULT_RANGE);
  const brief = useBrief(range);

  return (
    <ModuleErrorBoundary moduleName="brief" resetKeys={[range]}>
      {/* AdminShell.Main carries no padding — each page owns its own gutter. */}
      <div className={classes.board}>
        {/* The page heading, in every state. The hero's label is an h2 under
            it; the skeleton, the failure and the empty state have no heading
            of their own, and a landing page with no h1 is a hole in the tree
            for anyone navigating by headings. */}
        <VisuallyHidden component="h1">
          {brief.data ? `Brief · ${brief.data.meta.subject}` : "Brief"}
        </VisuallyHidden>
        {brief.isPending ? (
          <BoardSkeleton />
        ) : brief.isError ? (
          <BoardFailure
            message={getApiErrorMessage(brief.error)}
            onRetry={() => void brief.refetch()}
          />
        ) : (
          <Board onRangeChange={setRange} range={range} snapshot={brief.data} />
        )}
      </div>
    </ModuleErrorBoundary>
  );
}

interface BoardProps {
  snapshot: BriefSnapshot;
  range: BriefRange;
  onRangeChange: (range: BriefRange) => void;
}

/** The board itself, once the read has landed. */
function Board({ snapshot, range, onRangeChange }: BoardProps) {
  const empty = snapshot.stories.length === 0;

  return (
    <>
      <BoardControls
        meta={snapshot.meta}
        onRangeChange={onRangeChange}
        range={range}
      />

      {empty ? (
        <BoardEmpty />
      ) : (
        <>
          <HeroFigure net={snapshot.net} />

          {snapshot.signal ? <SignalBlock signal={snapshot.signal} /> : null}

          <Stack component="section" gap="sm">
            <SectionHeading
              aside="24h mentions · velocity · net above the name"
              title="Stories · one line each"
            />
            <div className={classes.spines}>
              {snapshot.stories.map((story) => (
                <StorySpine key={story.id} story={story} />
              ))}
            </div>
          </Stack>

          <StatStrip stats={snapshot.stats} />

          <div className={[classes.rowVolume, classes.inkRule].join(" ")}>
            <BitColumns days={snapshot.dailyVolume} />
            <DotHistogram distribution={snapshot.distribution} />
          </div>

          <div className={[classes.rowChannels, classes.hairRule].join(" ")}>
            <DotHeatmap matrix={snapshot.channels} />
            <ShareOfVoice share={snapshot.shareOfVoice} />
            <HourlyColumns hourly={snapshot.hourly} />
          </div>

          <div className={[classes.rowSources, classes.hairRule].join(" ")}>
            <TopSources meta={snapshot.meta} sources={snapshot.sources} />
            <Calibration calibration={snapshot.calibration} />
          </div>
        </>
      )}

      <FreshnessLine meta={snapshot.meta} />
    </>
  );
}

export default ModuleBrief;
