"use client";

import {
  Badge,
  Box,
  Button,
  Group,
  Skeleton,
  Stack,
  Text,
} from "@peppermint/ui";

import {
  actorLabel,
  formatGregorian,
  useActorDirectory,
  useRejectEvidence,
  useVerifyEvidence,
  type EvidenceStatus,
} from "@/lib/work";
import { tokens } from "@/config/design";
import { SURFACE_RADIUS, SURFACE_RADIUS_PX } from "../../../cases.styles";
import { useEvidence } from "../../CaseProfile.hooks";
import type { EvidencePanelProps } from "./EvidencePanel.types";

const STATUS_COLOR: Record<EvidenceStatus, string> = {
  submitted: "blue",
  pending_verification: "yellow",
  verified: "green",
  rejected: "red",
  superseded: "gray",
  invalid: "gray",
};

const RESOLVABLE: ReadonlySet<EvidenceStatus> = new Set([
  "submitted",
  "pending_verification",
]);

function humanize(value: string): string {
  const spaced = value.replace(/_/g, " ");
  return spaced.charAt(0).toUpperCase() + spaced.slice(1);
}

/**
 * The case's evidence and where each piece stands. Submitting is the tab card's
 * header action, so nothing here competes with it.
 */
export function EvidencePanel({ workId }: EvidencePanelProps) {
  const query = useEvidence(workId, true);
  const verify = useVerifyEvidence(workId);
  const reject = useRejectEvidence(workId);

  const evidence = query.data ?? [];
  const actorDir = useActorDirectory(evidence.map((e) => e.submitted_by));
  const pending = verify.isPending || reject.isPending;

  return (
    <Stack gap="md">
      {query.isLoading ? (
        <Stack gap={8}>
          <Skeleton height={64} radius={SURFACE_RADIUS} />
          <Skeleton height={64} radius={SURFACE_RADIUS} />
        </Stack>
      ) : query.isError ? (
        <Group gap="sm">
          <Text fz="sm" c={tokens.muted2}>
            Couldn&apos;t load evidence.
          </Text>
          <Button
            size="compact-xs"
            variant="subtle"
            onClick={() => query.refetch()}
          >
            Retry
          </Button>
        </Group>
      ) : evidence.length === 0 ? (
        <Text fz="sm" c="dimmed" ta="center" py="lg">
          No evidence submitted yet.
        </Text>
      ) : (
        <Stack gap={8}>
          {evidence.map((e) => (
            <Box
              key={e.id}
              p={12}
              style={{
                borderRadius: SURFACE_RADIUS_PX,
                border: `1px solid ${tokens.line}`,
              }}
            >
              <Group justify="space-between" wrap="nowrap" align="flex-start">
                <Box style={{ minWidth: 0 }}>
                  <Text fz="14px" fw={600} c={tokens.ink} lineClamp={1}>
                    {e.title}
                  </Text>
                  <Text fz="12px" c={tokens.muted} mt={2}>
                    {humanize(e.evidence_type)} ·{" "}
                    {actorLabel(e.submitted_by, actorDir)} ·{" "}
                    {formatGregorian(e.submitted_at)}
                  </Text>
                </Box>
                <Badge
                  color={STATUS_COLOR[e.verification_status]}
                  variant="light"
                  radius={SURFACE_RADIUS}
                  size="sm"
                  style={{ flexShrink: 0 }}
                >
                  {humanize(e.verification_status)}
                </Badge>
              </Group>

              {e.text_payload || e.external_reference ? (
                <Text fz="13px" c={tokens.muted2} mt={8} lineClamp={2}>
                  {e.text_payload || e.external_reference}
                </Text>
              ) : null}

              {RESOLVABLE.has(e.verification_status) ? (
                <Group gap="xs" mt={10}>
                  <Button
                    size="compact-xs"
                    variant="light"
                    color="green"
                    loading={pending}
                    onClick={() => verify.mutate(e.id)}
                  >
                    Verify
                  </Button>
                  <Button
                    size="compact-xs"
                    variant="light"
                    color="red"
                    loading={pending}
                    onClick={() => reject.mutate(e.id)}
                  >
                    Reject
                  </Button>
                </Group>
              ) : null}
            </Box>
          ))}
        </Stack>
      )}
    </Stack>
  );
}
