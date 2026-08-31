"use client";

import { useState } from "react";
import Link from "next/link";

import { ModuleErrorBoundary } from "@peppermint/admin";
import {
  Anchor,
  Button,
  Group,
  Paper,
  SimpleGrid,
  Skeleton,
  Stack,
  Text,
  TextInput,
} from "@peppermint/ui";
import {
  ArrowClockwiseIcon,
  MagnifyingGlassIcon,
  WarningIcon,
} from "@peppermint/ui/icons";

import { BsDate, ComplaintStatusChip } from "@/components";
import {
  SEARCH_PLACEHOLDER,
  SEARCH_SCOPE_LABEL,
} from "@/modules/core/registry";

import {
  IDLE_MESSAGE,
  NO_RESULTS_MESSAGE,
  REGISTRY_HREF,
} from "./search.constants";
import { useComplaintSearch } from "./search.hooks";
import type { SearchResult } from "./search.types";

/**
 * Find one complaint by its ID or title. Nothing else.
 *
 * **The one question:** does this complaint already exist, and where is it?
 * Not "show me everything about Ward 6 water complaints this month" — that is
 * the registry's filtered list, one link away from every state on this page.
 * This screen answers a narrower question fast: an operator with a public ID
 * read off a phone call, or a few words of a title they remember.
 *
 * **A `ContainedModule`, deliberately not `DataTableShell`.** A table implies
 * columns, and columns imply filters. This searches exactly two fields and
 * returns a flat list an operator scans top to bottom; a five-column table
 * here would promise sorting and filtering that do not exist for this query.
 *
 * **Identity is not searchable, on purpose (UC-003).** A complainant's name,
 * phone, or email will never surface a row here even when the seed data
 * technically contains one — see `search.fixtures.ts`. That is not a gap to
 * fill later; it is the scope this screen is chartered with, and the scope
 * note under the search box says so permanently, not only when a search comes
 * back empty.
 *
 * **Three states, not two.** Before any query is typed, the operator has
 * asked nothing — that is not "zero results" and must not read like a search
 * that failed. A search that returns nothing is a *second*, distinct state:
 * expected, not a fault, and it repeats the scope and offers the registry's
 * filters rather than leaving the operator to guess why nothing came back.
 *
 * Output contract: idle (before any query), loading, request-failed (with
 * retry), no-results, and results are all handled below. Empty is **N/A** —
 * distinct from no-results; there is no state where the endpoint returns
 * successfully with an empty *scope*, only an empty *result set*, which
 * no-results already covers. Permission-denied is **N/A** — gunaso has no auth
 * yet, so there is no role to deny. Read-only, archived, and
 * conflicting-edits are **N/A** — this page mutates nothing; it only
 * navigates to a complaint that owns those states itself.
 */
export function ModuleSearch() {
  const [rawQuery, setRawQuery] = useState("");
  const { data, error, isPending, refetch, trimmedQuery } =
    useComplaintSearch(rawQuery);

  const idle = trimmedQuery.length === 0;
  const loading = !idle && isPending;
  const failed = !idle && !loading && Boolean(error);
  const results = !idle && !loading && !failed ? (data?.results ?? []) : null;

  return (
    <ModuleErrorBoundary moduleName="search">
      {/* AdminShell.Main carries no padding — see dashboard.tsx for the same note. */}
      <Stack gap="lg" p="md">
        <Text component="h1" fw={700} size="lg">
          Find a complaint
        </Text>

        <Paper p="md" withBorder>
          <TextInput
            aria-label="Search by Complaint ID or title"
            leftSection={<MagnifyingGlassIcon size={16} />}
            onChange={(event) => setRawQuery(event.currentTarget.value)}
            placeholder={SEARCH_PLACEHOLDER}
            value={rawQuery}
          />
          {/* Permanent — not confessed only in the no-results state below. An
              operator who types a phone number has to see why nothing will
              ever come back, without waiting for the search to fail first. */}
          <Text c="dimmed" mt="sm" size="xs">
            <Text component="span" fw={700} inherit>
              This searches the Complaint ID and the title. Nothing else.
            </Text>{" "}
            Not the description, not the staff summary, and never a
            complainant&apos;s name, phone, or email — {SEARCH_SCOPE_LABEL} is
            the whole scope, and identity is deliberately not searchable. To
            narrow by category, place, status, or date, use the{" "}
            <Anchor component={Link} href={REGISTRY_HREF} inherit>
              registry&apos;s filters
            </Anchor>
            .
          </Text>
        </Paper>

        {idle && (
          <Text c="dimmed" size="sm">
            {IDLE_MESSAGE}
          </Text>
        )}

        {loading && (
          <SimpleGrid cols={{ base: 1, sm: 2, lg: 3 }} spacing="xs">
            <Skeleton height={72} radius="sm" />
            <Skeleton height={72} radius="sm" />
            <Skeleton height={72} radius="sm" />
          </SimpleGrid>
        )}

        {failed && (
          <Group gap="xs">
            <Group c="red" gap={6} wrap="nowrap">
              <WarningIcon aria-label="Search failed" size={16} />
              <Text size="sm">Couldn&apos;t search complaints.</Text>
            </Group>
            <Button
              leftSection={<ArrowClockwiseIcon size={12} />}
              onClick={() => void refetch()}
              size="compact-xs"
              variant="subtle"
            >
              Try again
            </Button>
          </Group>
        )}

        {results && results.length === 0 && (
          <Stack gap="xs">
            <Text size="sm">{NO_RESULTS_MESSAGE}</Text>
            <Anchor component={Link} href={REGISTRY_HREF} size="sm">
              Open the registry
            </Anchor>
          </Stack>
        )}

        {results && results.length > 0 && (
          <Stack gap="xs">
            <Text c="dimmed" size="sm">
              {results.length} result{results.length === 1 ? "" : "s"}
            </Text>
            {/* Three across on a desk, two on a tablet, one on a phone — a hit
                is a short card, so a single full-width column wastes the row. */}
            <SimpleGrid cols={{ base: 1, sm: 2, lg: 3 }} spacing="xs">
              {results.map((result) => (
                <SearchResultRow key={result.id} result={result} />
              ))}
            </SimpleGrid>
          </Stack>
        )}
      </Stack>
    </ModuleErrorBoundary>
  );
}

/**
 * One hit: the title as the anchor, then a dimmed identity line — public ID,
 * status, registration date. No affordance beyond the link; there is nothing
 * to act on from a search result, only somewhere to go.
 */
function SearchResultRow({ result }: { result: SearchResult }) {
  const hasRegistrationDate = Boolean(
    result.registeredAtBs ?? result.registeredAtAd,
  );

  return (
    <Paper h="100%" p="sm" withBorder>
      <Stack gap={4}>
        <Anchor
          component={Link}
          fw={600}
          href={`/complaints/${result.id}`}
          size="sm"
        >
          {result.title}
        </Anchor>
        {/* Wraps: in a one-third column the identity line no longer fits on
            one row, and truncating a public ID would be worse than a wrap. */}
        <Group gap={6}>
          <Text c="dimmed" ff="monospace" size="xs">
            {result.publicId ?? "No public ID"}
          </Text>
          <Text c="dimmed" size="xs">
            ·
          </Text>
          <ComplaintStatusChip size="xs" status={result.status} />
          {hasRegistrationDate ? (
            <>
              <Text c="dimmed" size="xs">
                · registered
              </Text>
              <BsDate
                ad={result.registeredAtAd}
                bs={result.registeredAtBs}
                size="xs"
                variant="inline"
              />
            </>
          ) : (
            <Text c="dimmed" size="xs">
              · not registered
            </Text>
          )}
        </Group>
      </Stack>
    </Paper>
  );
}

export default ModuleSearch;
