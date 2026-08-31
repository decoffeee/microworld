"use client";

import { Box, Paper, Progress, SimpleGrid, Text } from "@peppermint/ui";

import { MonoText, SectionLabel } from "@/components";
import { tokens } from "@/config/design";
import { SURFACE_RADIUS, SURFACE_RADIUS_PX } from "../../../cases.styles";
import type { WorkStatsProps } from "./WorkStats.types";

interface MetricTileProps {
  label: string;
  value: string;
  sub?: string;
  /** The one dark tile — reserved for the anchor metric (progress). */
  dark?: boolean;
  children?: React.ReactNode;
}

function MetricTile({ label, value, sub, dark, children }: MetricTileProps) {
  const body = (
    <>
      <SectionLabel c={dark ? "rgba(255,255,255,0.55)" : tokens.muted}>
        {label}
      </SectionLabel>
      {/* 20px, not 24 — a full date ("30 Jul 2026") has to fit the tile at the
          narrowest column width without clipping. */}
      <MonoText
        fz="20px"
        fw={700}
        mt={8}
        c={dark ? tokens.paper : tokens.ink}
        style={{ lineHeight: 1.15 }}
      >
        {value}
      </MonoText>
      {sub ? (
        <Text
          fz="11px"
          fw={600}
          mt={2}
          c={dark ? "rgba(255,255,255,0.55)" : tokens.muted}
        >
          {sub}
        </Text>
      ) : null}
      {children}
    </>
  );

  // The dark tile carries its own surface; the rest are bordered paper so they
  // stay legible on the ModalPaper background.
  return dark ? (
    <Box
      p="14px 16px"
      style={{ background: tokens.tile, borderRadius: SURFACE_RADIUS_PX }}
    >
      {body}
    </Box>
  ) : (
    <Paper withBorder radius={SURFACE_RADIUS} p="14px 16px">
      {body}
    </Paper>
  );
}

/**
 * The case's four numbers — progress, open tasks, due, created. Answers "where
 * is this case?" at a glance, directly above the task list it summarizes.
 */
export function WorkStats({ view }: WorkStatsProps) {
  const { progress } = view;
  const openTasks = progress.total - progress.done;

  // Two across, always — four tiles in the work column would squeeze the date
  // values at every width below xl.
  return (
    <SimpleGrid cols={2} spacing={10}>
      <MetricTile
        dark
        label="Progress"
        value={`${progress.pct}%`}
        sub={`${progress.done} of ${progress.total} tasks`}
      >
        <Progress
          value={progress.pct}
          color="brand"
          size="sm"
          radius="xl"
          mt={10}
          aria-label={`Progress ${progress.pct}%`}
        />
      </MetricTile>
      <MetricTile
        label="Open tasks"
        value={`${openTasks}`}
        sub={`${progress.total} total`}
      />
      <MetricTile
        label="Due"
        value={view.dueLabel || "—"}
        sub={view.dueBs || undefined}
      />
      <MetricTile
        label="Created"
        value={view.createdLabel}
        sub={`Updated ${view.updatedLabel}`}
      />
    </SimpleGrid>
  );
}
