"use client";

import { useState } from "react";

import { useRouter } from "next/navigation";

import { ModuleErrorBoundary } from "@peppermint/admin";
import {
  Alert,
  Button,
  Grid,
  Skeleton,
  Stack,
  Switch,
  Text,
  Title,
  VisuallyHidden,
} from "@peppermint/ui";
import { InfoIcon } from "@peppermint/ui/icons";

import { DEFAULT_PAGE_SIZE } from "@/lib/pagination";

import { AppDetailDrawer } from "./components/app-detail-drawer";
import { AppRail } from "./components/app-rail";
import { PermissionTree } from "./components/permission-tree";
import {
  INCLUDE_INACTIVE_LABEL,
  NOT_YET_ENFORCED_NOTE,
  TREE_HEADING,
  TREE_LEAD,
  TREE_NOT_INVENTORY_NOTE,
} from "./policy.constants";
import { useApplications, usePermissionTree } from "./policy.hooks";

/**
 * `/policy` — the registry's primary surface: an applications rail beside the
 * permission tree it filters (`policy_engine` §"Interaction model").
 *
 * ## Why this module is `[CUSTOM]`
 *
 * Read-only, addressed by `permission_key` rather than a UUID, and the
 * primary surface is a grouped tree, not a table — no admin shell fits that.
 * Built deliberately, modelled on `policy_engine_flows.md`
 * (`docs/backend/policy_engine/`), the backend's own worked example.
 *
 * ## Three panes on a phone
 *
 * A tree beside a detail beside a tab strip is the hardest layout in this
 * phase to make work at ~400px. This route solves its half: the rail and the
 * tree are two `Grid.Col`s that stack (rail above tree) below `sm`, the same
 * collapse `catalogue/taxonomy`'s `TypesTab` master-detail already uses. The
 * detail route's three-tab layout is `pages/detail/policy-detail.tsx`'s own
 * problem — a single route never has to solve both at once.
 *
 * ## The sentence this screen exists to carry
 *
 * `NOT_YET_ENFORCED_NOTE`, stated once near the tree, not left to a tooltip:
 * every endpoint below carries a permission key, and no view in the app
 * consults one yet. This registry describes the permission surface; it does
 * not gate a request (`policy_engine` gap #7).
 *
 * ### Output contract
 *
 * Loading is a skeleton rail beside a skeleton tree. An **unsynced
 * registry** renders as an orienting empty state, not a blank tree
 * (`policy_engine_flows.md` step 1's failure note). Request-failed is inline
 * with retry, for the rail and the tree independently — a failed apps call
 * must not blank a tree that loaded fine. Permission-denied is N/A: any
 * `is_staff` session reaches this screen. Read-only: there is no write
 * anywhere in this module.
 */
export function ModulePolicy() {
  const router = useRouter();
  const [page, setPage] = useState(1);
  const [selectedAppKey, setSelectedAppKey] = useState<string | null>(null);
  const [includeInactive, setIncludeInactive] = useState(false);
  const [detailAppKey, setDetailAppKey] = useState<string | null>(null);

  const apps = useApplications(page);
  const tree = usePermissionTree(selectedAppKey, includeInactive);

  return (
    <ModuleErrorBoundary
      moduleName="Policy registry"
      resetKeys={[selectedAppKey, includeInactive]}
    >
      <VisuallyHidden component="h1">Policy registry</VisuallyHidden>
      <Stack gap="md" p="lg">
        <Stack gap={4}>
          <Title order={2} size="h3">
            {TREE_HEADING}
          </Title>
          <Text c="dimmed" size="sm">
            {TREE_LEAD}
          </Text>
        </Stack>

        <Alert
          color="ink"
          icon={<InfoIcon size={16} />}
          p="sm"
          radius="sm"
          variant="light"
        >
          {NOT_YET_ENFORCED_NOTE}
        </Alert>

        <Grid gap="md">
          <Grid.Col span={{ base: 12, sm: 4 }}>
            <Stack gap="sm">
              {apps.isPending ? (
                <Stack gap="xs">
                  {[0, 1, 2].map((row) => (
                    <Skeleton height={28} key={row} radius="sm" />
                  ))}
                </Stack>
              ) : apps.isError ? (
                <Stack align="flex-start" gap="xs">
                  <Text fz="sm">Applications could not be loaded.</Text>
                  <Button
                    onClick={() => void apps.refetch()}
                    size="xs"
                    variant="default"
                  >
                    Try again
                  </Button>
                </Stack>
              ) : (
                <AppRail
                  apps={apps.data?.rows ?? []}
                  onOpenDetail={setDetailAppKey}
                  onPageChange={setPage}
                  onSelect={setSelectedAppKey}
                  page={page}
                  pageSize={DEFAULT_PAGE_SIZE}
                  selectedAppKey={selectedAppKey}
                  total={apps.data?.total ?? 0}
                />
              )}
            </Stack>
          </Grid.Col>

          <Grid.Col span={{ base: 12, sm: 8 }}>
            <Stack gap="sm">
              <Switch
                checked={includeInactive}
                label={INCLUDE_INACTIVE_LABEL}
                onChange={(event) =>
                  setIncludeInactive(event.currentTarget.checked)
                }
                size="xs"
              />

              {tree.isPending ? (
                <Stack gap="xs">
                  {[0, 1, 2, 3].map((row) => (
                    <Skeleton height={24} key={row} radius="sm" />
                  ))}
                </Stack>
              ) : tree.isError ? (
                <Stack align="flex-start" gap="xs">
                  <Text fz="sm">The permission tree could not be loaded.</Text>
                  <Button
                    onClick={() => void tree.refetch()}
                    size="xs"
                    variant="default"
                  >
                    Try again
                  </Button>
                </Stack>
              ) : (tree.data?.length ?? 0) === 0 ? (
                <Text c="dimmed" fz="sm">
                  No permissions registered
                  {selectedAppKey ? " for this application" : ""} yet.
                </Text>
              ) : (
                <>
                  <PermissionTree
                    apps={tree.data ?? []}
                    onActivate={(permissionKey) =>
                      router.push(`/policy/${permissionKey}`)
                    }
                  />
                  <Text c="dimmed" fz={10}>
                    {TREE_NOT_INVENTORY_NOTE}
                  </Text>
                </>
              )}
            </Stack>
          </Grid.Col>
        </Grid>
      </Stack>

      <AppDetailDrawer
        appKey={detailAppKey}
        onClose={() => setDetailAppKey(null)}
        onOpenEndpoint={(permissionKey) => {
          setDetailAppKey(null);
          router.push(`/policy/${permissionKey}`);
        }}
      />
    </ModuleErrorBoundary>
  );
}

export default ModulePolicy;
