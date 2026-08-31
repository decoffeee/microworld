"use client";

import { useRouter } from "next/navigation";
import {
  Box,
  Button,
  Center,
  Grid,
  Loader,
  ManageHeader,
  ModalPaper,
  ModuleHeader,
  Stack,
  Text,
} from "@peppermint/ui";
import { ArrowLeftIcon } from "@phosphor-icons/react/dist/csr/ArrowLeft";

import { OrgContextPicker } from "@/components";
import { useOrgContext } from "@/lib/orgContext";
import {
  DisposalQueue,
  RetentionPolicyPanel,
  ScanFindings,
} from "./components";

/**
 * The records desk: what must be kept, what is due for destruction, and what
 * the scanner has flagged.
 *
 * Three questions that are each somebody's job to answer and that nothing else
 * surfaces — a scan regression in particular is discoverable only by looking
 * here, since nothing notifies anyone.
 */
export function ModuleDocumentRecords() {
  const router = useRouter();
  const org = useOrgContext();

  const shell = (children: React.ReactNode) => (
    <Box p="md">
      <ModalPaper>
        <ModuleHeader
          breadcrumbItems={[
            { label: "Documents", href: "/documents" },
            { label: "Records", href: "/documents/records" },
          ]}
          right={
            <Button
              variant="subtle"
              size="compact-xs"
              color="gray"
              leftSection={<ArrowLeftIcon size={13} aria-hidden />}
              onClick={() => router.push("/documents")}
            >
              Back to documents
            </Button>
          }
        />
        <Box p="md">{children}</Box>
      </ModalPaper>
    </Box>
  );

  if (org.isLoading) {
    return shell(
      <Center py="xl">
        <Loader size="sm" color="brand" />
      </Center>,
    );
  }

  if (org.needsSelection || !org.organizationId) {
    return shell(
      <OrgContextPicker
        contexts={org.contexts}
        active={org.active}
        onSelect={org.setActive}
        variant="blocking"
        description="Records are scoped to one organization. Pick which one to manage."
      />,
    );
  }

  const organizationId = org.organizationId;

  return shell(
    <Stack gap="lg">
      <ManageHeader
        title="Records"
        description="Retention schedules, what's due for disposal, and what the security scanner has flagged."
      />
      <Grid columns={13} gap={16}>
        <Grid.Col span={{ base: 13, lg: 7 }}>
          <Stack gap="md">
            <RetentionPolicyPanel organizationId={organizationId} />
            <ScanFindings organizationId={organizationId} />
          </Stack>
        </Grid.Col>
        <Grid.Col span={{ base: 13, lg: 6 }}>
          <DisposalQueue organizationId={organizationId} />
        </Grid.Col>
      </Grid>
      <Text size="xs" c="dimmed">
        Disposal destroys a record under its schedule. It does not guarantee the
        file&apos;s bytes are erased — several documents can share one file, and
        erasure is a separate operation this system can neither trigger nor
        confirm.
      </Text>
    </Stack>,
  );
}
