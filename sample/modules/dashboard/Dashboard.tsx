"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  Box,
  Button,
  Divider,
  Group,
  Modal,
  ModalPaper,
  ModuleHeader,
  ScrollArea,
  SegmentedControl,
  Skeleton,
  Stack,
  Text,
  UnstyledButton,
  useMediaQuery,
} from "@peppermint/ui";
import { ArrowClockwiseIcon } from "@phosphor-icons/react/dist/csr/ArrowClockwise";
import { PlusIcon } from "@phosphor-icons/react/dist/csr/Plus";
import { WarningCircleIcon } from "@phosphor-icons/react/dist/csr/WarningCircle";
import { WarningIcon } from "@phosphor-icons/react/dist/csr/Warning";

import { tokens } from "@/config/design";
import {
  notConnected,
  useDashboardBoard,
  useDrawer,
  useMetricsPreview,
} from "./Dashboard.hooks";
import type { DashboardVariant } from "./Dashboard.hooks";
import { AwaitingYou } from "./components/AwaitingYou";
import { FocusHero } from "./components/FocusHero";
import { FocusPicker } from "./components/FocusHero/components/FocusPicker";
import { TaskFlowBoard } from "./components/TaskFlowBoard";
import { WorkFilesRail } from "./components/WorkFilesRail";
import { AttentionRail } from "./components/AttentionRail";
import { MetricsRail } from "./components/MetricsRail";
import { TaskDrawer } from "./components/TaskDrawer";
import { AMBER, FOCUS_LIMIT } from "./module.api";

const GREETING_NAME = "Minister";
const TODAY = "Wednesday, 16 July";

export function ModuleDashboard() {
  const router = useRouter();
  const [variant, setVariant] = useState<DashboardVariant>("populated");
  const [pickerOpened, setPickerOpened] = useState(false);
  const metrics = useMetricsPreview(variant);
  const board = useDashboardBoard();
  const drawer = useDrawer();
  const isNarrow = useMediaQuery("(max-width: 60em)");

  const isLoading = board.isLoading || metrics.isLoading;
  const isError = board.isError || metrics.isError;

  const retryAll = () => {
    board.refetch();
    void metrics.refetch();
  };

  // Only the MetricsRail sample remains mock-backed (no real metrics endpoint
  // exists yet) — the toggle now previews just that KPI/momentum sample.
  const previewControl = (
    <SegmentedControl
      size="xs"
      radius="md"
      value={variant}
      onChange={(v) => setVariant(v as DashboardVariant)}
      data={[
        { value: "populated", label: "Today" },
        { value: "empty", label: "First run" },
      ]}
      aria-label="Preview populated or first-run metrics sample"
    />
  );

  return (
    <>
      <ModuleHeader
        breadcrumbItems={[{ label: "Dashboard", href: "/dashboard" }]}
        right={
          <Group gap="xs" mr="sm">
            <Button
              size="xs"
              leftSection={<PlusIcon size={16} aria-label="Add task" />}
              onClick={() => {}}
            >
              New Task
            </Button>
          </Group>
        }
      />

      <ModalPaper withBorder>
        <ScrollArea h="100%">
          {board.partialErrorCaseCount > 0 ? (
            <Box px="md" pt={6}>
              <Group gap={6} wrap="nowrap" align="center">
                <WarningIcon size={13} weight="bold" color={AMBER} />
                <Text fz="11px" fw={600} c={AMBER}>
                  {board.partialErrorCaseCount} case
                  {board.partialErrorCaseCount === 1 ? "" : "s"} couldn&rsquo;t
                  load their tasks — showing what&rsquo;s available.
                </Text>
              </Group>
            </Box>
          ) : null}
          {isLoading ? (
            <LoadingState />
          ) : isError || !metrics.data ? (
            <ErrorState onRetry={retryAll} />
          ) : (
            <Box
              style={{
                display: "flex",
                flexDirection: isNarrow ? "column" : "row",
                alignItems: "stretch",
              }}
            >
              {/* Primary column — focus hero, a line, then the flow board */}
              <Stack gap={0} style={{ flex: "1 1 560px", minWidth: 0 }}>
                <FocusHero
                  greetingName={GREETING_NAME}
                  today={TODAY}
                  focus={board.focus}
                  team={board.team}
                  doneThisWeek={board.doneThisWeek}
                  onHoldNow={board.onHoldNow}
                  onToggleDone={board.toggleFocusDone}
                  onContinue={board.onContinue}
                  onSetState={board.setFocusState}
                  onChooseFocus={() => setPickerOpened(true)}
                  previewControl={previewControl}
                />
                <Divider color={tokens.line} />
                <Box style={{ padding: "18px 20px 22px" }}>
                  <TaskFlowBoard
                    flowByColumn={board.flowByColumn}
                    wipCount={board.wipCount}
                    wipFull={board.wipFull}
                    onMove={board.moveFlow}
                    onOpen={drawer.open}
                    onQuickComplete={board.quickComplete}
                    onOpenTasks={() => router.push("/tasks")}
                  />
                </Box>
              </Stack>

              {/* Vertical line between columns (horizontal when stacked) */}
              {isNarrow ? (
                <Divider color={tokens.line} />
              ) : (
                <Box
                  style={{
                    width: 1,
                    background: tokens.line,
                    alignSelf: "stretch",
                    flex: "0 0 auto",
                  }}
                />
              )}

              {/* Rail — attention → work files → this week + momentum */}
              <Stack
                gap={0}
                style={{
                  flex: "1 1 320px",
                  minWidth: 0,
                  maxWidth: isNarrow ? undefined : 380,
                }}
              >
                <AttentionRail
                  items={board.attention}
                  onAction={() => router.push("/tasks")}
                />
                <Divider color={tokens.line} />
                <WorkFilesRail
                  files={board.workFiles}
                  onOpenFile={(file) => router.push(`/cases/${file.id}`)}
                  onViewAll={() => router.push("/cases")}
                />
                <Divider color={tokens.line} />
                <MetricsRail
                  kpis={metrics.data.kpis}
                  momentum={metrics.data.momentum}
                  onPlanTomorrow={notConnected}
                />
              </Stack>
            </Box>
          )}
        </ScrollArea>
      </ModalPaper>

      <FocusPicker
        opened={pickerOpened}
        onClose={() => setPickerOpened(false)}
        options={board.pickerOptions}
        selectedIds={board.focusTaskIds}
        maxSelected={FOCUS_LIMIT}
        onToggle={board.toggleFocusTask}
      />

      <TaskDrawer
        task={drawer.task}
        opened={drawer.opened}
        onClose={drawer.close}
        onComplete={(id) => {
          board.quickComplete(id);
          drawer.close();
        }}
        onMove={(id, to) => {
          board.moveFlow(id, to);
          drawer.close();
        }}
        onArchive={() => {
          notConnected();
          drawer.close();
        }}
      />

      {/* Auto-focus swap offer (spec §5) — never silently overwrites a pick */}
      <Modal
        opened={board.swapOffer !== null}
        onClose={board.dismissSwap}
        title="Focus is full — swap in this urgent task?"
        centered
        radius={tokens.radius.card}
      >
        {board.swapOffer ? (
          <Stack gap={14}>
            <Text fz="13px" fw={500} c={tokens.muted2}>
              <b>{board.swapOffer.incoming.title}</b> is high priority and due
              today. Pick a focus task to replace, or keep your current focus.
            </Text>
            <Stack gap={8}>
              {board.focus.map((f) => (
                <UnstyledButton
                  key={f.id}
                  onClick={() => board.acceptSwap(f.id)}
                  p={12}
                  style={{
                    borderRadius: 12,
                    border: `1px solid ${tokens.line}`,
                    textAlign: "left",
                  }}
                >
                  <Text fz="13px" fw={600} c={tokens.ink}>
                    Replace: {f.title}
                  </Text>
                </UnstyledButton>
              ))}
            </Stack>
            <Group justify="flex-end">
              <Button variant="subtle" color="gray" onClick={board.dismissSwap}>
                Keep current focus
              </Button>
            </Group>
          </Stack>
        ) : null}
      </Modal>
    </>
  );
}

function LoadingState() {
  return (
    <Box p="md" style={{ display: "flex", flexWrap: "wrap", gap: 14 }}>
      <Stack gap={14} style={{ flex: "1 1 560px", minWidth: 0 }}>
        <Skeleton height={300} radius="md" />
        <Skeleton height={280} radius="md" />
      </Stack>
      <Stack gap={12} style={{ flex: "1 1 320px", minWidth: 0, maxWidth: 380 }}>
        <Skeleton height={200} radius="md" />
        <Skeleton height={220} radius="md" />
        <Skeleton height={200} radius="md" />
      </Stack>
    </Box>
  );
}

function ErrorState({ onRetry }: { onRetry: () => void }) {
  return (
    <Stack align="center" gap={12} py={80}>
      <WarningCircleIcon size={36} weight="duotone" color={tokens.muted} />
      <Text fz="15px" fw={700} c={tokens.ink}>
        Couldn&rsquo;t load your dashboard
      </Text>
      <Text fz="13px" fw={500} c={tokens.muted2} ta="center" maw={320}>
        Something went wrong fetching today&rsquo;s focus. Try again.
      </Text>
      <Button
        variant="light"
        color="brand"
        radius="xl"
        leftSection={<ArrowClockwiseIcon size={15} weight="bold" />}
        onClick={onRetry}
      >
        Retry
      </Button>
    </Stack>
  );
}
