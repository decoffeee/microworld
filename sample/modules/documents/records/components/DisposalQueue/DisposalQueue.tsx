"use client";

import { useRouter } from "next/navigation";
import {
  Button,
  Group,
  Paper,
  Skeleton,
  Stack,
  Text,
  useQuery,
} from "@peppermint/ui";

import { tokens } from "@/config/design";
import { documentKeys, listDisposalCandidates } from "@/lib/documents";
import type { RecordsPanelProps } from "../../Records.types";

/**
 * Documents whose retention has elapsed and which no open hold protects.
 *
 * A snapshot, not a live view: holds placed since it loaded are not reflected,
 * so a disposal can still refuse. There is also no bulk action — the backend
 * has no bulk endpoint, and each disposal is a separate, irreversible decision
 * that deserves its own confirmation.
 */
export function DisposalQueue({ organizationId }: RecordsPanelProps) {
  const router = useRouter();
  const query = useQuery({
    queryKey: documentKeys.disposalCandidates(organizationId),
    queryFn: () => listDisposalCandidates({ organization_id: organizationId }),
    retry: false,
  });

  return (
    <Paper withBorder radius="md" p="md">
      <Stack gap="sm">
        <Group justify="space-between" align="center">
          <Text fw={600} size="sm">
            Due for disposal
          </Text>
          <Button
            size="compact-xs"
            variant="subtle"
            color="gray"
            onClick={() => void query.refetch()}
          >
            Refresh
          </Button>
        </Group>

        {query.isLoading ? (
          <Skeleton height={40} radius="sm" />
        ) : query.isError ? (
          <Text size="sm" c="dimmed">
            Couldn&apos;t load the queue. Your account may not hold the disposal
            permission.
          </Text>
        ) : (query.data?.items.length ?? 0) === 0 ? (
          <Text size="sm" c="dimmed">
            Nothing is due for disposal.
          </Text>
        ) : (
          <Stack gap={0}>
            {query.data?.items.map((doc, index) => (
              <Group
                key={doc.id}
                justify="space-between"
                wrap="nowrap"
                py={9}
                style={{
                  borderTop:
                    index === 0 ? undefined : `1px solid ${tokens.line}`,
                }}
              >
                <Text size="sm" truncate>
                  {doc.title_en || doc.title_np || doc.title_romanized}
                </Text>
                <Button
                  size="compact-xs"
                  variant="subtle"
                  color="brand"
                  onClick={() => router.push(`/documents/${doc.id}`)}
                >
                  Review
                </Button>
              </Group>
            ))}
            <Text size="xs" c={tokens.muted} pt="sm">
              Each disposal is decided and confirmed on the document itself.
              Holds placed since this list loaded aren&apos;t shown here.
            </Text>
          </Stack>
        )}
      </Stack>
    </Paper>
  );
}
