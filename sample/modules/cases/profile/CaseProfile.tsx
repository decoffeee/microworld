"use client";

import { useState } from "react";
import { useParams, useRouter } from "next/navigation";
import {
  AccessMenu,
  Avatar,
  Box,
  Button,
  Divider,
  Grid,
  Group,
  ManageHeader,
  ModalPaper,
  ModuleHeader,
  ScrollArea,
  Skeleton,
  Stack,
  Text,
  useDisclosure,
} from "@peppermint/ui";
import { ArrowLeftIcon } from "@phosphor-icons/react/dist/csr/ArrowLeft";

import { AssignModal } from "@/components";
import {
  useArchiveTask,
  useArchiveWork,
  useCompleteTask,
  useRestoreWork,
  useStartTask,
  useStartWork,
  useSubmitWorkForClosure,
  useSubmitWorkForReview,
} from "@/lib/work";
import { SURFACE_RADIUS } from "../cases.styles";
import {
  useCaseProfile,
  useProfileView,
  useVisibleActivity,
} from "./CaseProfile.hooks";
import {
  availableWorkActions,
  FORM_BACKED_TASK_ACTIONS,
  FORM_BACKED_WORK_ACTIONS,
  type TaskActionKind,
  type TaskChipView,
  type WorkActionKind,
} from "./caseView";
import {
  ActivityModal,
  AttachDocumentModal,
  CreateTaskModal,
  EvidenceModal,
  InsightsRail,
  ProfileToolbar,
  TaskCommandModal,
  WorkCommandModal,
  WorkStats,
  WorkTabs,
  type TaskCommandKind,
  type WorkCommandKind,
} from "./components";
import type { ModuleCaseProfileProps } from "./CaseProfile.types";

function ProfileNotice({ children }: { children: React.ReactNode }) {
  return (
    <Stack align="center" justify="center" h={320} gap="sm">
      {children}
    </Stack>
  );
}

export function ModuleCaseProfile({
  caseId: caseIdProp,
}: ModuleCaseProfileProps = {}) {
  const params = useParams<{ caseId: string }>();
  const router = useRouter();
  const caseId = caseIdProp ?? params.caseId;

  const {
    view,
    activity,
    organizationId,
    isLoading,
    isError,
    notFound,
    refetch,
  } = useCaseProfile(caseId);
  const { taskId, toggleTask, setTaskId, tab, setTab } = useProfileView();
  const visibleActivity = useVisibleActivity(activity, taskId);

  const startTask = useStartTask(caseId);
  const completeTask = useCompleteTask(caseId);
  const archiveTask = useArchiveTask(caseId);
  const pendingTaskId =
    (startTask.isPending && startTask.variables?.taskId) ||
    (completeTask.isPending && completeTask.variables?.taskId) ||
    (archiveTask.isPending && archiveTask.variables?.taskId) ||
    null;

  const [taskCommand, setTaskCommand] = useState<{
    kind: TaskCommandKind;
    task: { id: string; title: string };
  } | null>(null);

  const runTaskAction = (action: TaskActionKind, task: TaskChipView) => {
    if (FORM_BACKED_TASK_ACTIONS.has(action)) {
      setTaskCommand({
        kind: action as TaskCommandKind,
        task: { id: task.id, title: task.title },
      });
      return;
    }
    const vars = {
      taskId: task.id,
      payload: { aggregate_version: task.version },
    };
    if (action === "start") startTask.mutate(vars);
    else if (action === "complete") completeTask.mutate(vars);
    else if (action === "archive") archiveTask.mutate(vars);
  };

  const startWork = useStartWork(caseId);
  const archiveWork = useArchiveWork(caseId);
  const restoreWork = useRestoreWork(caseId);
  const submitReview = useSubmitWorkForReview(caseId);
  const submitClosure = useSubmitWorkForClosure(caseId);
  const [workCommand, setWorkCommand] = useState<WorkCommandKind | null>(null);
  const [assignOpened, assignModal] = useDisclosure(false);

  const workActionPending =
    startWork.isPending ||
    archiveWork.isPending ||
    restoreWork.isPending ||
    submitReview.isPending ||
    submitClosure.isPending;

  const runWorkAction = (action: WorkActionKind) => {
    // Checked ahead of the generic form-backed set below — "assign" opens the
    // shared `AssignModal`, never `WorkCommandModal` (which only knows
    // reopen/extend-deadline/close's field shapes).
    if (action === "assign") {
      assignModal.open();
      return;
    }
    if (FORM_BACKED_WORK_ACTIONS.has(action)) {
      setWorkCommand(action as WorkCommandKind);
      return;
    }
    const payload = { aggregate_version: view?.item.aggregate_version };
    if (action === "start") startWork.mutate(payload);
    else if (action === "archive") archiveWork.mutate(payload);
    else if (action === "restore") restoreWork.mutate(payload);
    else if (action === "submit_review") submitReview.mutate(payload);
    else if (action === "submit_closure") submitClosure.mutate(payload);
  };

  // Every tab's create form is opened from the work card's header, so its state
  // lives here beside the other case-level modals — not inside a tab panel.
  const [taskModalOpened, taskModal] = useDisclosure(false);
  const [activityModalOpened, activityModal] = useDisclosure(false);
  const [attachOpened, attachModal] = useDisclosure(false);
  const [evidenceOpened, evidenceModal] = useDisclosure(false);

  const filterTask = view?.tasks.find((t) => t.id === taskId);

  const breadcrumb = [
    { label: "Cases", href: "/cases" },
    { label: view?.title ?? "Case", href: `/cases/${caseId}` },
  ];

  const headerRight = (
    <Group gap="sm" mr="sm" wrap="nowrap">
      {view && view.people.length > 0 ? (
        <Avatar.Group spacing="sm">
          {view.people.slice(0, 4).map((p) => (
            <Avatar
              key={p.id}
              color={p.color}
              radius="xl"
              size={30}
              styles={{ placeholder: { fontSize: 11, fontWeight: 700 } }}
            >
              {p.initials}
            </Avatar>
          ))}
        </Avatar.Group>
      ) : null}
      <AccessMenu data={{ accounts: [], roles: [] }} />
    </Group>
  );

  return (
    <>
      <ModuleHeader breadcrumbItems={breadcrumb} right={headerRight} />

      <ModalPaper withBorder>
        <Stack gap={0} h="100%" style={{ overflow: "hidden" }}>
          {/* Fixed 40px command strip — back + case id, every case command. */}
          <ProfileToolbar
            reference={view?.referenceNumber}
            onBack={() => router.push("/cases")}
            actions={view ? availableWorkActions(view.item.status) : []}
            onAction={runWorkAction}
            actionPending={workActionPending}
            owner={view?.owner}
            dueLabel={view?.dueLabel}
          />
          <Divider />

          {isLoading ? (
            <Box>
              <Stack gap={10} px="md" py="xl">
                <Skeleton height={30} width={340} radius={SURFACE_RADIUS} />
                <Skeleton height={14} width={520} radius={SURFACE_RADIUS} />
              </Stack>
              <Divider />
              <Box px="md" py="md">
                <Grid columns={13} gap={12}>
                  <Grid.Col span={{ base: 13, lg: 8 }}>
                    <Skeleton height={480} radius={SURFACE_RADIUS} />
                  </Grid.Col>
                  <Grid.Col span={{ base: 13, lg: 5 }}>
                    <Stack gap={12}>
                      <Skeleton height={104} radius={SURFACE_RADIUS} />
                      <Skeleton height={360} radius={SURFACE_RADIUS} />
                    </Stack>
                  </Grid.Col>
                </Grid>
              </Box>
            </Box>
          ) : isError ? (
            <ProfileNotice>
              <Text c="dimmed" size="sm">
                Couldn&apos;t load this case.
              </Text>
              <Button size="xs" variant="light" onClick={() => refetch()}>
                Try again
              </Button>
            </ProfileNotice>
          ) : notFound || !view ? (
            <ProfileNotice>
              <Text c="dimmed" size="sm">
                Case not found.
              </Text>
              <Button
                size="xs"
                variant="light"
                leftSection={<ArrowLeftIcon size={14} />}
                onClick={() => router.push("/cases")}
              >
                Back to Cases
              </Button>
            </ProfileNotice>
          ) : (
            <ScrollArea style={{ flex: 1, minHeight: 0 }} type="hover">
              {/* Sub-header: the case's identity, given room of its own and closed
                with a rule before the working columns start. */}
              <Box px="md" py="sm">
                <ManageHeader
                  title={view.title}
                  description={view.objective}
                  visibleFrom="xs"
                />
              </Box>
              <Divider />

              <Box px="md" py="md">
                {/* 13 columns, not 12 — the requested 8 : 5 split of the row. */}
                <Grid columns={13} gap={12}>
                  {/* The work: one card, one tab per question, every "new" in
                      the same header slot. */}
                  <Grid.Col span={{ base: 13, lg: 8 }}>
                    <WorkTabs
                      view={view}
                      activity={visibleActivity}
                      tab={tab}
                      onTabChange={setTab}
                      selectedTaskId={taskId}
                      onToggleTask={toggleTask}
                      onTaskAction={runTaskAction}
                      pendingTaskId={pendingTaskId}
                      filterLabel={filterTask?.title}
                      onClearFilter={() => setTaskId(null)}
                      onCreateTask={taskModal.open}
                      onRecordActivity={activityModal.open}
                      onAttachFile={attachModal.open}
                      onSubmitEvidence={evidenceModal.open}
                      organizationId={organizationId}
                    />
                  </Grid.Col>

                  {/* The context: the numbers, state, ownership, people. */}
                  <Grid.Col span={{ base: 13, lg: 5 }}>
                    <Stack gap={12}>
                      <WorkStats view={view} />
                      <InsightsRail view={view} />
                    </Stack>
                  </Grid.Col>
                </Grid>
              </Box>
            </ScrollArea>
          )}
        </Stack>
      </ModalPaper>

      {view ? (
        <CreateTaskModal
          workId={caseId}
          responsibleUnit={view.item.responsible_unit}
          opened={taskModalOpened}
          onClose={taskModal.close}
        />
      ) : null}

      <WorkCommandModal
        workId={caseId}
        command={workCommand}
        onClose={() => setWorkCommand(null)}
      />

      <TaskCommandModal
        workId={caseId}
        command={taskCommand?.kind ?? null}
        task={taskCommand?.task ?? null}
        onClose={() => setTaskCommand(null)}
      />

      <AttachDocumentModal
        workId={caseId}
        organizationId={organizationId}
        opened={attachOpened}
        onClose={attachModal.close}
      />

      <EvidenceModal
        workId={caseId}
        organizationId={organizationId}
        opened={evidenceOpened}
        onClose={evidenceModal.close}
      />

      <ActivityModal
        workId={caseId}
        opened={activityModalOpened}
        onClose={activityModal.close}
      />

      <AssignModal
        opened={assignOpened}
        onClose={assignModal.close}
        kind="work"
        id={caseId}
        entityLabel={view?.title ?? "Case"}
      />
    </>
  );
}
