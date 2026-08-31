"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { ModuleErrorBoundary } from "@peppermint/admin";
import {
  Alert,
  Box,
  Button,
  Center,
  Group,
  Loader,
  Skeleton,
  Stack,
  Text,
} from "@peppermint/ui";
import { ArrowLeftIcon, WarningIcon } from "@peppermint/ui/icons";

import { WorkspaceHeader, WorkspaceTabs } from "./components";
import { useComplaint } from "./workspace.hooks";
import type { WorkspaceShellProps } from "./workspace.shell.types";
import classes from "./workspace.module.css";

/**
 * The complaint workspace — one record, seven tabs.
 *
 * **The question:** everything about this complaint, from whichever angle the
 * work needs right now.
 *
 * Rendered by the `complaints/[id]` segment layout, so the header and the tab
 * bar are mounted once and survive every tab change. Switching tabs is a
 * navigation that replaces only the panel below.
 *
 * > A complaint is never *in* another module — only seen from another angle.
 * > There is no "classification record" screen and no "attachments page": there
 * > is this complaint, read seven ways.
 *
 * ## The three states this shell owns
 *
 * Every tab inherits them, which is why they are here and not repeated seven
 * times:
 *
 * - **Loading** — the header's shape as a skeleton, so the page does not jump
 *   when the record lands.
 * - **Not found** — a 404 covers both an id that never existed and a complaint
 *   an administrator soft-deleted. **Deletion is never disclosed to staff**, so
 *   the two must render identically; the copy says the complaint is not there,
 *   never that it was removed.
 * - **Request-failed** — retry in place, because the operator has usually
 *   arrived here from a queue and losing their position costs more than the
 *   request did.
 */
export function WorkspaceShell({ complaintId, children }: WorkspaceShellProps) {
  const pathname = usePathname();
  const {
    data: complaint,
    isLoading,
    isError,
    error,
    refetch,
  } = useComplaint(complaintId);

  if (isLoading) {
    return (
      <Stack gap="lg" p="md">
        <Stack gap="xs">
          <Skeleton height={12} width={80} />
          <Skeleton height={26} width="55%" />
          <Skeleton height={12} width="40%" />
        </Stack>
        <Skeleton height={36} />
        <Center mih={160}>
          <Loader aria-label="Loading the complaint" size="sm" />
        </Center>
      </Stack>
    );
  }

  if (isError || !complaint) {
    // A not-found and a genuine failure are told apart by whether a retry could
    // possibly help. Retrying a 404 cannot, so it is not offered — a retry
    // button that will never work teaches the operator to distrust every one.
    const isNotFound = error?.name === "ComplaintNotFoundError";

    return (
      <Stack gap="lg" maw={620} p="md">
        <Alert
          color={isNotFound ? "gray" : "red"}
          icon={<WarningIcon size={16} />}
          title={
            isNotFound ? "No such complaint" : "Could not load the complaint"
          }
          variant="light"
        >
          <Stack gap="sm">
            <Text size="sm">
              {isNotFound
                ? "Nothing here matches that complaint. Check the ID, or find it from the registry."
                : "The request did not complete. Nothing has changed."}
            </Text>
            <Group gap="xs">
              {isNotFound ? null : (
                <Button onClick={() => void refetch()} size="xs">
                  Try again
                </Button>
              )}
              <Button
                component={Link}
                href="/registry"
                leftSection={<ArrowLeftIcon size={12} />}
                size="xs"
                variant="default"
              >
                Back to the registry
              </Button>
            </Group>
          </Stack>
        </Alert>
      </Stack>
    );
  }

  return (
    // `gap={0}` and no root padding: the header and the tab bar pad themselves,
    // and the panel below runs edge to edge on its own tint. See
    // `workspace.module.css` for why that band is not inset.
    //
    // `flex={1}`, **not** `mih="100%"`. `AdminShell` makes `AppShell.Main` a
    // flex column but Mantine gives it a `min-height`, never a `height`, so a
    // percentage has nothing definite to resolve against and collapses to
    // auto. The shell then ended exactly where its content did and the tinted
    // tab band stopped mid-page, leaving the page's own white below it on any
    // tab whose content is short. Growing into the column is the only thing
    // that reaches the bottom of the viewport.
    <Stack flex={1} gap={0}>
      <Stack gap="md" pt="md" px="md">
        <WorkspaceHeader complaint={complaint} />
        <WorkspaceTabs
          attachmentCount={complaint.attachmentCount}
          complaintId={complaintId}
          pathname={pathname}
        />
      </Stack>

      {/* Each tab gets its own boundary, so a tab that throws does not take the
          header and the tab bar with it — the operator can still switch away. */}
      <Box className={classes.tabPanel}>
        <ModuleErrorBoundary
          moduleName="Complaint workspace"
          resetKeys={[pathname]}
        >
          {children}
        </ModuleErrorBoundary>
      </Box>
    </Stack>
  );
}
