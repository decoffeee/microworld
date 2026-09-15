"use client";

import { useState } from "react";

import Link from "next/link";
import { useParams } from "next/navigation";

import { ModuleErrorBoundary } from "@peppermint/admin";
import {
  Anchor,
  Button,
  Group,
  Skeleton,
  Stack,
  Tabs,
  Text,
  VisuallyHidden,
} from "@peppermint/ui";
import {
  ArrowLeftIcon,
  ClockCounterClockwiseIcon,
  LinkSimpleIcon,
  ListChecksIcon,
} from "@peppermint/ui/icons";

import { ChangeLogTab } from "../../components/change-log-tab";
import { DependencyPanel } from "../../components/dependency-panel";
import { EndpointHeader } from "../../components/endpoint-header";
import { VersionHistoryTab } from "../../components/version-history-tab";
import { useEndpoint } from "../../policy.hooks";

const ICON = 14;

type DetailTab = "dependencies" | "versions" | "changelog";

/**
 * `/policy/[permissionKey]` — one endpoint's full history: its route/method/
 * risk, what it depends on, how its contract changed, and who changed it
 * (`policy_engine_flows.md`, "Audit one permission's full history").
 *
 * ## The route param has dots in it
 *
 * `useParams<{ permissionKey: string }>()` gives the raw Next.js dynamic
 * segment — `authenticate.user.delete`, not URL-decoded or re-escaped — and
 * every hook and API call below passes it straight through
 * (`policy_engine` §"The route param has dots in it"). There is no
 * `encodeURIComponent` anywhere in this file or in `policy.api.ts`.
 *
 * ## The tab lives in component state, not the URL
 *
 * Same reasoning as `catalogue/taxonomy`'s `ModuleTaxonomy`: the operator's
 * position inside the three tabs is not a destination worth bookmarking
 * separately from the permission key itself.
 *
 * ### Output contract
 *
 * Loading is a skeleton shaped like the header. Not-found (an unregistered or
 * mistyped key — §"unknown permission" — endpoints retire via deprecation,
 * never deletion) and request-failed share one recovery screen, the same
 * `customer-view.tsx` / `order-view.tsx` pattern. Permission-denied is N/A —
 * any `is_staff` session reaches this page. Read-only throughout: nothing on
 * this page writes.
 */
export function ModulePolicyDetail() {
  const params = useParams<{ permissionKey: string }>();
  const permissionKey = params?.permissionKey ?? "";
  const endpoint = useEndpoint(permissionKey);
  const [tab, setTab] = useState<DetailTab>("dependencies");

  return (
    <ModuleErrorBoundary moduleName="Permission" resetKeys={[permissionKey]}>
      <VisuallyHidden component="h1">Permission detail</VisuallyHidden>
      <Stack gap="md" p="lg">
        <Anchor component={Link} href="/policy" size="xs">
          <Group gap={4} wrap="nowrap">
            <ArrowLeftIcon size={12} />
            Policy registry
          </Group>
        </Anchor>

        {endpoint.isPending ? (
          <Stack gap="md">
            <Skeleton height={24} radius="sm" width={280} />
            <Skeleton height={16} radius="sm" width={180} />
            <Skeleton height={80} radius="sm" />
          </Stack>
        ) : endpoint.isError || !endpoint.data ? (
          <Stack align="flex-start" gap="sm">
            <Text fw={600} fz="h4">
              That permission could not be opened
            </Text>
            <Text c="dimmed" size="sm">
              The key may be mistyped, or it was never registered. Endpoints
              retire through deprecation, not deletion — a valid key never
              simply disappears.
            </Text>
            <Group gap="xs">
              <Button
                onClick={() => void endpoint.refetch()}
                size="xs"
                variant="default"
              >
                Try again
              </Button>
              <Button
                component={Link}
                href="/policy"
                size="xs"
                variant="subtle"
              >
                Back to the registry
              </Button>
            </Group>
          </Stack>
        ) : (
          <Stack gap="lg">
            <EndpointHeader endpoint={endpoint.data} />

            <Tabs
              onChange={(value) =>
                setTab((value as DetailTab) ?? "dependencies")
              }
              value={tab}
            >
              <Tabs.List>
                <Tabs.Tab
                  leftSection={<LinkSimpleIcon size={ICON} />}
                  value="dependencies"
                >
                  Dependencies
                </Tabs.Tab>
                <Tabs.Tab
                  leftSection={<ClockCounterClockwiseIcon size={ICON} />}
                  value="versions"
                >
                  Version history
                </Tabs.Tab>
                <Tabs.Tab
                  leftSection={<ListChecksIcon size={ICON} />}
                  value="changelog"
                >
                  Change log
                </Tabs.Tab>
              </Tabs.List>

              {/* `keepMounted={false}`: the changelog panel owns a `DataTableShell`
                  with its own persisted state, and neither the other two panels
                  nor it need to fetch before their tab is opened. */}
              <Tabs.Panel keepMounted={false} pt="md" value="dependencies">
                <DependencyPanel permissionKey={permissionKey} />
              </Tabs.Panel>
              <Tabs.Panel keepMounted={false} pt="md" value="versions">
                <VersionHistoryTab permissionKey={permissionKey} />
              </Tabs.Panel>
              <Tabs.Panel keepMounted={false} pt="md" value="changelog">
                <ChangeLogTab permissionKey={permissionKey} />
              </Tabs.Panel>
            </Tabs>
          </Stack>
        )}
      </Stack>
    </ModuleErrorBoundary>
  );
}

export default ModulePolicyDetail;
