"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { ModuleErrorBoundary, openReasonConfirmModal } from "@peppermint/admin";
import { Anchor, Button, Group, Stack, Tooltip } from "@peppermint/ui";
import {
  ArchiveIcon,
  ClockCounterClockwiseIcon,
  CopySimpleIcon,
  PauseIcon,
  PencilSimpleIcon,
  PlayIcon,
} from "@peppermint/ui/icons";

import {
  Caption,
  Eyebrow,
  MaybeLink,
  Mono,
  Pill,
  SectionHeading,
  StatTile,
  StatTiles,
} from "@/components";
import { getApiErrorMessage } from "@/lib/api";
import { formatCount, formatDateRange, formatRelative } from "@/lib/format";

import { WatchFailure, WatchLoading, WatchNotFound } from "../../components";
import {
  CASE_MODE_LABELS,
  CHANNEL_LABELS,
  COUNTRY_OPTIONS,
  COVERAGE_HREF,
  KIND_LABELS,
  LANGUAGE_OPTIONS,
  WATCH_TONES,
} from "../../watches.constants";
import {
  useArchiveWatch,
  useDuplicateWatch,
  usePauseWatch,
  useRestoreWatch,
  useResumeWatch,
  useWatch,
} from "../../watches.hooks";
import type { WatchDetail } from "../../watches.types";
import {
  archiveConsequence,
  isNotFound,
  quietHours,
  sourcesMissing,
  sourcesRatio,
} from "../../watches.utils";

import classes from "../../watches.module.css";

const ICON_SIZE = 14;
/** Collected inside the last hour is what "live" means on this page. */
const LIVE_WITHIN_HOURS = 1;

/**
 * One watch.
 *
 * **The question:** what exactly does this watch run, how healthy is it, what
 * depends on it, and what changed?
 *
 * Detail-page shape (DESIGN.md pattern B): the header carries identity, state
 * and the primary act; the strip carries the load-bearing health; the panels
 * carry what the watch actually *is*; the history carries how it got that way.
 *
 * Archive sits at the far right of the header, apart from the quiet
 * secondaries — a dangerous target is a distant one (1.5) — and asks for a
 * reason with the consequence named, including what stops updating and that it
 * can be restored.
 */
export function ModuleWatchView() {
  const { id } = useParams<{ id: string }>();
  const watch = useWatch(id);

  if (watch.isPending) return <WatchLoading />;

  if (watch.isError) {
    return isNotFound(watch.error) ? (
      <WatchNotFound />
    ) : (
      <WatchFailure
        message={getApiErrorMessage(watch.error)}
        onRetry={() => void watch.refetch()}
      />
    );
  }

  return (
    <ModuleErrorBoundary moduleName="watches" resetKeys={[id]}>
      <WatchBoard watch={watch.data} />
    </ModuleErrorBoundary>
  );
}

function WatchBoard({ watch }: { watch: WatchDetail }) {
  const router = useRouter();
  const pause = usePauseWatch();
  const resume = useResumeWatch();
  const duplicate = useDuplicateWatch();
  const archive = useArchiveWatch();
  const restore = useRestoreWatch();

  const archived = watch.status === "archived";
  const missing = sourcesMissing(watch.health);
  const quiet = quietHours(watch);

  const openArchive = () =>
    openReasonConfirmModal({
      title: `Archive ${watch.name}?`,
      consequence: archiveConsequence(watch.usage),
      confirmLabel: "Archive the watch",
      reasonLabel: "Why is it being archived?",
      reasonPlaceholder: "The window closed and the coverage stopped.",
      onConfirm: (reason) => archive.mutateAsync({ id: watch.id, reason }),
    });

  return (
    <div className={classes.page}>
      <header className={classes.header}>
        <Stack gap={6}>
          <h1 className={classes.title}>{watch.name}</h1>
          <Group gap="xs">
            <Pill live={isLive(watch)}>{WATCH_TONES[watch.status].label}</Pill>
            <Eyebrow>{kindLine(watch)}</Eyebrow>
          </Group>
        </Stack>

        <Group gap="xs" wrap="wrap">
          {archived ? (
            <>
              {/* Disabled with the reason attached rather than removed: the
                  operator who came here to edit needs to learn what to do
                  instead, and a control that vanished teaches nothing. */}
              <Tooltip label="Restore it to edit." position="bottom" withArrow>
                <Button
                  aria-disabled
                  data-disabled
                  leftSection={
                    <PencilSimpleIcon aria-hidden size={ICON_SIZE} />
                  }
                  onClick={(event) => event.preventDefault()}
                >
                  Edit
                </Button>
              </Tooltip>
              <Button
                className={classes.destructive}
                color="ink"
                leftSection={
                  <ClockCounterClockwiseIcon aria-hidden size={ICON_SIZE} />
                }
                loading={restore.isPending}
                onClick={() => restore.mutate(watch.id)}
                variant="outline"
              >
                Restore
              </Button>
            </>
          ) : (
            <>
              <Button
                component={Link}
                href={`/watches/${watch.id}/edit`}
                leftSection={<PencilSimpleIcon aria-hidden size={ICON_SIZE} />}
              >
                Edit
              </Button>
              {watch.status === "active" ? (
                <Button
                  leftSection={<PauseIcon aria-hidden size={ICON_SIZE} />}
                  loading={pause.isPending}
                  onClick={() => pause.mutate(watch.id)}
                  variant="subtle"
                >
                  Pause
                </Button>
              ) : (
                <Button
                  leftSection={<PlayIcon aria-hidden size={ICON_SIZE} />}
                  loading={resume.isPending}
                  onClick={() => resume.mutate(watch.id)}
                  variant="subtle"
                >
                  Resume
                </Button>
              )}
              <Button
                leftSection={<CopySimpleIcon aria-hidden size={ICON_SIZE} />}
                loading={duplicate.isPending}
                onClick={() =>
                  duplicate.mutate(watch.id, {
                    onSuccess: (copy) => router.push(`/watches/${copy.id}`),
                  })
                }
                variant="subtle"
              >
                Duplicate
              </Button>
              <Button
                className={classes.destructive}
                color="red"
                leftSection={<ArchiveIcon aria-hidden size={ICON_SIZE} />}
                onClick={openArchive}
                variant="outline"
              >
                Archive
              </Button>
            </>
          )}
        </Group>
      </header>

      <StatTiles columns={5}>
        <StatTile
          label="Items · 7d"
          note={`${formatCount(watch.health.independent7d)} from original sources`}
          value={formatCount(watch.health.items7d)}
        />
        <StatTile
          label="Sources"
          note={
            missing > 0 ? (
              <span className={classes.bad}>
                {formatCount(missing)} not delivering ·{" "}
                <MaybeLink href={COVERAGE_HREF} quiet>
                  Coverage
                </MaybeLink>
              </span>
            ) : (
              "all delivering"
            )
          }
          value={sourcesRatio(watch.health)}
          voice="mono"
        />
        <StatTile
          label="Collected"
          note={
            quiet !== null ? (
              <span className={classes.bad}>quiet {quiet}h</span>
            ) : undefined
          }
          value={
            watch.health.lastCollectedAt
              ? formatRelative(watch.health.lastCollectedAt)
              : "never"
          }
          voice="mono"
        />
        <StatTile
          label="Used in"
          value={<UsageValue watch={watch} />}
          voice="mono"
        />
        <StatTile
          label="Edited"
          note={`by ${watch.updatedBy}`}
          value={formatRelative(watch.updatedAt)}
          voice="mono"
        />
      </StatTiles>

      <div className={classes.panels}>
        <Stack component="section" gap="sm">
          <SectionHeading
            aside={`capitals: ${CASE_MODE_LABELS[watch.query.caseMode].toLowerCase()}`}
            title="Query"
          />
          {watch.query.mode === "boolean" ? (
            <pre className={classes.boolean}>{watch.query.boolean}</pre>
          ) : (
            <Stack gap="xs">
              <TermRow label="All of" terms={watch.query.all} />
              <TermRow label="Any of" terms={watch.query.any} />
              <TermRow label="None of" terms={watch.query.none} />
            </Stack>
          )}
        </Stack>

        <Stack component="section" gap="sm">
          <SectionHeading aside="where it looks" title="Scope" />
          <Stack gap="xs">
            <TermRow
              label="Channels"
              terms={watch.scope.channels.map(
                (channel) => CHANNEL_LABELS[channel],
              )}
            />
            <TermRow
              empty="any language"
              label="Languages"
              terms={watch.scope.languages.map(labelFor(LANGUAGE_OPTIONS))}
            />
            <TermRow
              empty="anywhere"
              label="Countries"
              terms={watch.scope.countries.map(labelFor(COUNTRY_OPTIONS))}
            />
            <TermRow
              empty="none named"
              label="Entities"
              terms={watch.entities.map((entity) =>
                entity.country
                  ? `${entity.name} · ${entity.kind} · ${entity.country}`
                  : `${entity.name} · ${entity.kind}`,
              )}
            />
          </Stack>
        </Stack>
      </div>

      <Stack component="section" gap="sm">
        <SectionHeading aside="newest first" title="History" />
        <ul className={classes.history}>
          {watch.history.map((change) => (
            <li
              className={classes.change}
              key={`${change.at}${change.summary}`}
            >
              <Mono>{formatRelative(change.at)}</Mono>
              <Caption>
                {change.summary} · {change.by}
              </Caption>
            </li>
          ))}
          <li className={classes.change}>
            <Mono>{formatRelative(watch.createdAt)}</Mono>
            <Caption>Created by {watch.createdBy}</Caption>
          </li>
        </ul>
      </Stack>
    </div>
  );
}

/**
 * What depends on this watch, with the stories linked.
 *
 * The story count is the only part that leads anywhere today, and it leads to
 * the stories list already filtered to this watch — which is the question
 * someone reading "6 stories" is about to ask.
 */
function UsageValue({ watch }: { watch: WatchDetail }) {
  const { usage } = watch;
  if (!usage.brief && usage.stories === 0 && usage.signals === 0) {
    return <>nothing yet</>;
  }

  const parts: React.ReactNode[] = [];
  if (usage.brief) parts.push("Brief");
  if (usage.stories > 0) {
    parts.push(
      <Anchor
        component={Link}
        href={`/stories?watch=${watch.id}`}
        inherit
        key="stories"
      >
        {formatCount(usage.stories)} {usage.stories === 1 ? "story" : "stories"}
      </Anchor>,
    );
  }
  if (usage.signals > 0) {
    parts.push(
      `${formatCount(usage.signals)} ${usage.signals === 1 ? "signal" : "signals"}`,
    );
  }

  return (
    <>
      {parts.map((part, index) => (
        <span key={index}>
          {index > 0 ? " · " : null}
          {part}
        </span>
      ))}
    </>
  );
}

/** One labelled row of pills, or the word that says the list is empty. */
function TermRow({
  label,
  terms,
  empty = "none",
}: {
  label: string;
  terms: string[];
  empty?: string;
}) {
  return (
    <div className={classes.termRow}>
      <Eyebrow className={classes.termLabel}>{label}</Eyebrow>
      {terms.length === 0 ? (
        <Caption>{empty}</Caption>
      ) : (
        <div className={classes.terms}>
          {terms.map((term) => (
            <Pill key={term}>{term}</Pill>
          ))}
        </div>
      )}
    </div>
  );
}

function labelFor(options: { value: string; label: string }[]) {
  return (value: string) =>
    options.find((option) => option.value === value)?.label ?? value;
}

/** "Standing subject", or "Event · 12 Aug – 3 Sep". */
function kindLine(watch: WatchDetail): string {
  if (watch.kind === "subject" || !watch.window) return KIND_LABELS.subject;
  return `Event · ${formatDateRange(watch.window.from, watch.window.to)}`;
}

/** Active, and collected within the hour — the only thing the red dot means. */
function isLive(watch: WatchDetail): boolean {
  if (watch.status !== "active" || !watch.health.lastCollectedAt) return false;
  const hours =
    (Date.now() - new Date(watch.health.lastCollectedAt).getTime()) / 3_600_000;
  return hours <= LIVE_WITHIN_HOURS;
}

export default ModuleWatchView;
