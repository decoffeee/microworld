"use client";

import { useState } from "react";
import {
  Alert,
  Group,
  Paper,
  Skeleton,
  Stack,
  Switch,
  Text,
  useQuery,
} from "@peppermint/ui";
import { WarningIcon } from "@phosphor-icons/react/dist/csr/Warning";

import { StatusPill } from "@/components";
import { tokens } from "@/config/design";
import {
  SCAN_TRIGGER_LABEL,
  documentKeys,
  listScanFindings,
} from "@/lib/documents";
import { formatGregorian } from "@/lib/work";
import type { RecordsPanelProps } from "../../Records.types";

/**
 * What the malware scanner has found.
 *
 * This screen exists because nothing else surfaces a regression: no alert, no
 * email, no event. Content that was clean when released and has since been
 * flagged is discoverable *only* by querying here, which is why the panel says
 * so rather than sitting quietly empty.
 *
 * A finding attaches to bytes, not to a document — one finding can concern
 * several documents that share the same file — so no document is named here,
 * because the API genuinely does not say which.
 */
export function ScanFindings({ organizationId }: RecordsPanelProps) {
  const [regressionsOnly, setRegressionsOnly] = useState(false);

  const params = {
    organization_id: organizationId,
    ...(regressionsOnly ? { regressions_only: true } : {}),
  };
  const query = useQuery({
    queryKey: documentKeys.scanFindings(params),
    queryFn: () => listScanFindings(params),
    retry: false,
  });

  const rows = query.data?.items ?? [];
  const regressions = rows.filter((finding) => finding.is_regression);

  return (
    <Paper withBorder radius="md" p="md">
      <Stack gap="sm">
        <Group justify="space-between" align="center">
          <Text fw={600} size="sm">
            Security scan findings
          </Text>
          <Switch
            size="xs"
            color="brand"
            label="Regressions only"
            checked={regressionsOnly}
            onChange={(event) =>
              setRegressionsOnly(event.currentTarget.checked)
            }
          />
        </Group>

        {regressions.length > 0 && !regressionsOnly ? (
          <Alert
            variant="light"
            color="orange"
            icon={<WarningIcon size={16} aria-hidden />}
          >
            {regressions.length} file
            {regressions.length === 1 ? " was" : "s were"} clean when released
            and {regressions.length === 1 ? "has" : "have"} since been flagged.
            Those files already stopped being served automatically — revoking a
            release records the decision, it doesn&apos;t do the stopping.
          </Alert>
        ) : null}

        {query.isLoading ? (
          <Skeleton height={40} radius="sm" />
        ) : query.isError ? (
          <Text size="sm" c="dimmed">
            Couldn&apos;t load scan findings. Your account may not hold the
            permission for them.
          </Text>
        ) : rows.length === 0 ? (
          <Text size="sm" c="dimmed">
            Nothing flagged. Nothing notifies anyone of a regression, so this is
            worth checking periodically rather than waiting to be told.
          </Text>
        ) : (
          <Stack gap={0}>
            {rows.map((finding, index) => (
              <Stack
                key={finding.id}
                gap={2}
                py={9}
                style={{
                  borderTop:
                    index === 0 ? undefined : `1px solid ${tokens.line}`,
                }}
              >
                <Group gap={8}>
                  <Text size="sm">{finding.signature || finding.verdict}</Text>
                  <StatusPill dot={finding.is_regression}>
                    {finding.verdict}
                  </StatusPill>
                  {finding.is_regression ? (
                    <StatusPill fg={tokens.accentDark} bg={tokens.accentSoft}>
                      Regression
                    </StatusPill>
                  ) : null}
                </Group>
                <Text size="xs" c="dimmed">
                  {SCAN_TRIGGER_LABEL[finding.trigger]} ·{" "}
                  {formatGregorian(finding.scanned_at)}
                </Text>
              </Stack>
            ))}
          </Stack>
        )}
      </Stack>
    </Paper>
  );
}
