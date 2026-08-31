"use client";

import { ModuleErrorBoundary } from "@peppermint/admin";
import { Button, Skeleton, Stack, Text, Title } from "@peppermint/ui";
import { ArrowClockwiseIcon, WarningIcon } from "@peppermint/ui/icons";

import { CandidateCard } from "./components";
import {
  candidateKeys,
  useAcceptCandidate,
  useDuplicateCandidates,
  useRejectCandidate,
} from "./candidates.hooks";

/**
 * The duplicate-candidate queue — proposed matches waiting for a person to
 * decide.
 *
 * **The one question:** are these two records the same incident, or two
 * separate ones that happen to look alike?
 *
 * A `ContainedModule` — one card list, no nested route. It is deliberately not
 * a table (`components/candidate-card/CandidateCard.tsx` explains why): each
 * row is a pair of complaints and two attached decisions, which a table row
 * cannot render without either losing the "and" or making one complaint look
 * subordinate to the other.
 *
 * ## What this queue is not
 *
 * It is not the system concluding anything. A candidate is a colleague's
 * proposal — the match score travelled with it as their evidence, not a
 * verdict this module re-asserts. Two people may legitimately disagree with
 * a score, which is why the copy throughout says "proposed by" and "score
 * N" rather than "confidence" or "match found."
 *
 * That distinction is carried by the cards' own wording, not by a standing
 * banner above the list: a notice every reader has already read on every prior
 * visit stops being read, and costs the queue a screenful before the first
 * decision. The words on each card have to survive on their own.
 *
 * Any status may appear here, drafts and withdrawn records included — that is
 * normal, not a bug (a colleague can propose a match before either record has
 * finished its own lifecycle). Accepting a pair links them; nothing is ever
 * merged and nothing is ever deleted — both complaints keep their own
 * Complaint ID, complainant, attachments, timeline and tracking credential.
 *
 * ## Output contract
 *
 * - **Empty** — owned by this module: "Nothing waiting" copy, no red, no icon
 *   implying a problem (an empty duplicate queue is the queue working).
 * - **No-results** — N/A: this queue carries no search or filter to narrow
 *   against: see `unclassified.hooks.ts` for the queue that does.
 * - **Loading** — three skeleton cards, matching the real card's shape closely
 *   enough that the layout does not jump on load.
 * - **Request-failed** — an inline alert with a named retry, not a full-page
 *   crash; `ModuleErrorBoundary` still wraps the module for anything that
 *   escapes the query's own error state.
 * - **Permission-denied** — N/A: gunaso has no auth yet, so there is no role to
 *   deny (see `dashboard.tsx` for the same call). Becomes real the day
 *   `lib/api.ts` gains its auth callbacks.
 * - **Read-only** — N/A: every candidate here is actionable by any staff
 *   member; there is no reviewer-only or locked variant of this queue.
 * - **Archived** — N/A: a decided candidate is not archived, it is shown
 *   read-only in place (`CandidateCard`'s `accepted` / `rejected` branch) —
 *   it never leaves the list, so there is no separate archived view to build.
 * - **Conflicting edits** — N/A: neither decision here is a field edit with a
 *   last-write-wins race; accept/reject are one-shot state transitions the
 *   candidate's own `decision` union already makes idempotent to re-render.
 */
export function ModuleQueueCandidates() {
  const candidates = useDuplicateCandidates();
  const acceptCandidate = useAcceptCandidate();
  const rejectCandidate = useRejectCandidate();

  const pendingCount =
    candidates.data?.filter((candidate) => candidate.decision === "pending")
      .length ?? 0;

  return (
    <ModuleErrorBoundary moduleName="duplicate-candidates">
      {/* AdminShell.Main carries no padding — each page owns its own gutter. */}
      <Stack gap="lg" p="md">
        <Stack gap={2}>
          <Title order={2} size="h3">
            Duplicate candidates
          </Title>
          <Text c="dimmed" size="sm">
            Proposed matches waiting for a person to decide.{" "}
            {candidates.isPending ? "" : `${pendingCount} pending.`}
          </Text>
        </Stack>

        <CandidateList
          acceptCandidate={acceptCandidate}
          candidates={candidates}
          rejectCandidate={rejectCandidate}
        />
      </Stack>
    </ModuleErrorBoundary>
  );
}

interface CandidateListProps {
  candidates: ReturnType<typeof useDuplicateCandidates>;
  acceptCandidate: ReturnType<typeof useAcceptCandidate>;
  rejectCandidate: ReturnType<typeof useRejectCandidate>;
}

/**
 * State resolution, kept separate so the module component above reads as
 * layout. Order matters: a stale error must not paint over a refetch in
 * flight, so loading is checked first — the same ordering `BentoTile` uses.
 */
function CandidateList({
  candidates,
  acceptCandidate,
  rejectCandidate,
}: CandidateListProps) {
  if (candidates.isPending) {
    return (
      <Stack gap="md">
        <Skeleton height={96} radius="md" />
        <Skeleton height={96} radius="md" />
        <Skeleton height={96} radius="md" />
      </Stack>
    );
  }

  if (candidates.isError) {
    return (
      <Stack align="flex-start" gap="sm">
        <Stack gap={4}>
          <Text c="red" fw={500} size="sm">
            <WarningIcon aria-hidden size={14} /> Couldn&apos;t load the
            candidate queue.
          </Text>
        </Stack>
        <Button
          leftSection={<ArrowClockwiseIcon size={14} />}
          onClick={() => void candidates.refetch()}
          size="xs"
          variant="light"
        >
          Try again
        </Button>
      </Stack>
    );
  }

  const rows = candidates.data ?? [];

  if (rows.length === 0) {
    // Calm, not alarmed — an empty duplicate queue means every proposal has
    // been decided, which is the queue doing its job.
    return (
      <Text c="dimmed" size="sm">
        Nothing waiting. Every proposed match has a decision.
      </Text>
    );
  }

  return (
    <Stack gap="md">
      {rows.map((candidate) => (
        <CandidateCard
          acceptPending={
            acceptCandidate.isPending &&
            acceptCandidate.variables === candidate.id
          }
          candidate={candidate}
          key={candidate.id}
          onAccept={(id) => acceptCandidate.mutate(id)}
          onReject={(id, reason) => rejectCandidate.mutateAsync({ id, reason })}
          rejectPending={
            rejectCandidate.isPending &&
            rejectCandidate.variables?.id === candidate.id
          }
        />
      ))}
    </Stack>
  );
}

export { candidateKeys };
export default ModuleQueueCandidates;
