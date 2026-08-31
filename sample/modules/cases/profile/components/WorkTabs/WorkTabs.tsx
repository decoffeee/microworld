"use client";

import { Box, Button, Group, Paper, Tabs } from "@peppermint/ui";
import { PlusIcon } from "@phosphor-icons/react/dist/csr/Plus";

import { tokens } from "@/config/design";
import { SURFACE_RADIUS } from "../../../cases.styles";
import { useAttachments } from "../../CaseProfile.hooks";
import { ActivityTimeline } from "../ActivityTimeline";
import { EvidencePanel } from "../EvidencePanel";
import { FilesPanel } from "../FilesPanel";
import { ReviewPanel } from "../ReviewPanel";
import { TaskList } from "../TaskList";
import type { WorkTab } from "../../CaseProfile.hooks";
import type { WorkTabsProps } from "./WorkTabs.types";
import { workTabAction } from "./WorkTabs.utils";
import classes from "./WorkTabs.module.css";

/** The Files tab's data, kept in its own component so hooks stay unconditional. */
function FilesTab({ workId }: { workId: string }) {
  const query = useAttachments(workId, true);
  return (
    <FilesPanel
      attachments={query.data ?? []}
      isLoading={query.isLoading}
      isError={query.isError}
      onRetry={() => void query.refetch()}
    />
  );
}

/**
 * The case's whole work surface as one card: Tasks / Activity / Files /
 * Evidence / Review. Tasks opens it — picking a task there is what filters the
 * Activity feed — and each tab's single "new" sits in the same header slot,
 * where "New task" always was. People is not here: it stays in the context rail.
 */
export function WorkTabs({
  view,
  activity,
  tab,
  onTabChange,
  selectedTaskId,
  onToggleTask,
  onTaskAction,
  pendingTaskId,
  filterLabel,
  onClearFilter,
  onCreateTask,
  onRecordActivity,
  onAttachFile,
  onSubmitEvidence,
  organizationId,
}: WorkTabsProps) {
  const action = workTabAction(tab, {
    onCreateTask,
    onRecordActivity,
    onAttachFile,
    onSubmitEvidence,
    canAttach: Boolean(organizationId),
  });

  return (
    <Paper withBorder radius={SURFACE_RADIUS}>
      {/* `keepMounted={false}` is load-bearing: files / evidence / reviews each
          fetch on mount, and only the open tab should ask. */}
      <Tabs
        value={tab}
        onChange={(value) => onTabChange((value as WorkTab | null) ?? "tasks")}
        keepMounted={false}
      >
        <Group
          justify="space-between"
          align="flex-end"
          wrap="nowrap"
          gap="sm"
          px={18}
          pt={10}
          style={{ borderBottom: `1px solid ${tokens.line}` }}
        >
          <Tabs.List className={classes.list}>
            <Tabs.Tab className={classes.tab} value="tasks">
              Tasks · {view.tasks.length}
            </Tabs.Tab>
            <Tabs.Tab className={classes.tab} value="activity">
              Activity
            </Tabs.Tab>
            <Tabs.Tab className={classes.tab} value="files">
              Files
            </Tabs.Tab>
            <Tabs.Tab className={classes.tab} value="evidence">
              Evidence
            </Tabs.Tab>
            <Tabs.Tab className={classes.tab} value="review">
              Review
            </Tabs.Tab>
          </Tabs.List>

          {action ? (
            <Button
              size="xs"
              mb={8}
              leftSection={<PlusIcon size={15} aria-hidden />}
              onClick={action.onClick}
              style={{ flexShrink: 0 }}
            >
              {action.label}
            </Button>
          ) : null}
        </Group>

        {/* Task rows carry their own row padding and full-width separators. */}
        <Tabs.Panel value="tasks">
          <TaskList
            tasks={view.tasks}
            selectedId={selectedTaskId}
            onToggle={onToggleTask}
            onAction={onTaskAction}
            pendingTaskId={pendingTaskId}
          />
        </Tabs.Panel>

        <Tabs.Panel value="activity">
          <Box p={18}>
            <ActivityTimeline
              view={view}
              events={activity}
              filterLabel={filterLabel}
              onClearFilter={onClearFilter}
            />
          </Box>
        </Tabs.Panel>

        <Tabs.Panel value="files">
          <Box p={18}>
            <FilesTab workId={view.item.id} />
          </Box>
        </Tabs.Panel>

        <Tabs.Panel value="evidence">
          <Box p={18}>
            <EvidencePanel workId={view.item.id} />
          </Box>
        </Tabs.Panel>

        <Tabs.Panel value="review">
          <Box p={18}>
            <ReviewPanel workId={view.item.id} />
          </Box>
        </Tabs.Panel>
      </Tabs>
    </Paper>
  );
}
