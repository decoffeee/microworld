"use client";

import { Button, Group, Skeleton, Stack, Text } from "@peppermint/ui";
import { MagnifyingGlassIcon, WarningIcon } from "@peppermint/ui/icons";

import {
  MATCH_FACTOR_LABELS,
  SUGGESTIONS_CAPTION,
} from "../../duplicates.constants";
import type { SuggestedMatchesPanelProps } from "./SuggestedMatchesPanel.types";

/**
 * "Suggested matches" — the side panel's second section.
 *
 * **The question:** what does the suggestion engine believe might be the same
 * incident as this complaint — asked only when the operator asks it?
 *
 * ## The one rule this component exists to enforce
 *
 * Suggestions are **requested explicitly, by this button, never on typing.**
 * There is no search box here and no `useEffect` — the only way a row ever
 * appears is `onRequest` firing from a click. Do not wire this to any text
 * input's `onChange`, ever, however tempting a live-filtered list looks.
 *
 * A suggested row can never be linked directly from here — "Queue as a
 * candidate" only proposes the pairing to the duplicate-candidate queue,
 * where a colleague still decides. Nothing in this panel can, by itself,
 * change either complaint's group membership.
 *
 * ## Output contract
 * - **Empty** (idle, never requested) — the caption and the button only.
 * - **No-results** — "No likely matches right now." once requested.
 * - **Loading** — two skeleton rows, while the request the button triggered
 *   is in flight.
 * - **Request-failed** — inline note; pressing the button again retries.
 * - **Permission-denied / Read-only / Archived / Conflicting-edits** — N/A.
 */
export function SuggestedMatchesPanel({
  results,
  isFetching,
  isError,
  hasRequested,
  onRequest,
  onQueue,
  pendingComplaintId,
}: SuggestedMatchesPanelProps) {
  return (
    <Stack gap="xs">
      <Button
        leftSection={<MagnifyingGlassIcon size={14} />}
        loading={isFetching}
        onClick={onRequest}
        size="xs"
        variant="default"
      >
        Find suggested matches
      </Button>

      <Text c="dimmed" fz="xs">
        {SUGGESTIONS_CAPTION}
      </Text>

      <SuggestedMatchesBody
        hasRequested={hasRequested}
        isError={isError}
        isFetching={isFetching}
        onQueue={onQueue}
        pendingComplaintId={pendingComplaintId}
        results={results}
      />
    </Stack>
  );
}

function SuggestedMatchesBody({
  results,
  isFetching,
  isError,
  hasRequested,
  onQueue,
  pendingComplaintId,
}: Pick<
  SuggestedMatchesPanelProps,
  | "results"
  | "isFetching"
  | "isError"
  | "hasRequested"
  | "onQueue"
  | "pendingComplaintId"
>) {
  if (isFetching) {
    return (
      <Stack gap={6}>
        <Skeleton height={40} />
        <Skeleton height={40} />
      </Stack>
    );
  }

  if (isError) {
    return (
      <Group c="red" gap={6} wrap="nowrap">
        <WarningIcon aria-label="Failed" size={14} />
        <Text size="sm">The search for matches did not complete.</Text>
      </Group>
    );
  }

  if (!hasRequested) return null;

  if (!results || results.length === 0) {
    return (
      <Text c="dimmed" size="sm">
        No likely matches right now.
      </Text>
    );
  }

  return (
    <Stack gap={6}>
      {results.map((match) => (
        <Stack
          gap={4}
          key={match.complaintId}
          style={{
            border: "1px solid var(--mantine-color-default-border)",
            borderRadius: "var(--mantine-radius-sm)",
          }}
          p={8}
        >
          <Group gap={6} wrap="nowrap">
            <Text ff="monospace" fz="xs">
              {match.publicId ?? match.complaintId}
            </Text>
            <Text fz="sm" truncate>
              {match.title}
            </Text>
          </Group>

          <Text c="dimmed" fz={10}>
            {match.matchFactors
              .map((factor) => MATCH_FACTOR_LABELS[factor])
              .join(" · ")}
            {match.matchFactors.length ? " — " : ""}
            score {match.score}
          </Text>

          <Button
            loading={pendingComplaintId === match.complaintId}
            onClick={() => onQueue(match)}
            size="compact-xs"
            style={{ alignSelf: "flex-start" }}
            variant="light"
          >
            Queue as a candidate
          </Button>
        </Stack>
      ))}
    </Stack>
  );
}
