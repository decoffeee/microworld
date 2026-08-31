"use client";

import { useState } from "react";
import {
  Avatar,
  Badge,
  Box,
  Button,
  Group,
  Paper,
  Stack,
  Text,
} from "@peppermint/ui";
import { BuildingsIcon } from "@phosphor-icons/react/dist/csr/Buildings";

import { MonoText, SectionLabel, StatusPill } from "@/components";
import { tokens } from "@/config/design";
import { WORK_PRIORITY_LABEL, WORK_STATUS_LABEL } from "@/lib/work";
import {
  PRIORITY_STYLE,
  STATUS_STYLE,
  SURFACE_RADIUS,
  SURFACE_RADIUS_PX,
} from "../../../cases.styles";
import { PRIORITY_METER, type CaseView } from "../../caseView";
import type { InsightsRailProps } from "./InsightsRail.types";

/**
 * Where the case stands — status, priority and review flags as facts only. The
 * commands that change them live in the page toolbar, never beside the badges.
 */
function StatusCard({ view }: { view: CaseView }) {
  const status = STATUS_STYLE[view.item.status];
  const priority = PRIORITY_STYLE[view.priority];

  return (
    <Paper withBorder radius={SURFACE_RADIUS} p={20}>
      <SectionLabel>Case status</SectionLabel>

      <Group gap={8} mt={14} wrap="wrap">
        <StatusPill fg={status.fg} bg={status.bg} fz="11px" dot={status.fg}>
          {WORK_STATUS_LABEL[view.item.status]}
        </StatusPill>
        <Badge
          color={priority.color}
          variant="light"
          radius={SURFACE_RADIUS}
          size="md"
        >
          {WORK_PRIORITY_LABEL[view.priority]}
        </Badge>
        {view.reviewRequired ? (
          <StatusPill fg={tokens.purpleInk} bg={tokens.purpleSoft} fz="11px">
            Review required
          </StatusPill>
        ) : null}
      </Group>
    </Paper>
  );
}

/** Dark card: the accountable owner + responsible unit. */
function OwnerCard({ view }: { view: CaseView }) {
  const { owner } = view;
  if (!owner) return null;
  return (
    <Box
      p={20}
      style={{
        background: tokens.tile,
        borderRadius: SURFACE_RADIUS_PX,
        boxShadow: tokens.shadow.nav,
        color: tokens.paper,
      }}
    >
      <SectionLabel c={tokens.brandLight}>Accountable owner</SectionLabel>
      <Group gap={12} mt={14} wrap="nowrap">
        <Avatar
          color={owner.color}
          radius={SURFACE_RADIUS}
          size={44}
          styles={{ placeholder: { fontSize: 15, fontWeight: 700 } }}
        >
          {owner.initials}
        </Avatar>
        <Box style={{ minWidth: 0 }}>
          <Text fz="16px" fw={700} truncate>
            {owner.name}
          </Text>
          <Text fz="12px" c="rgba(255,255,255,0.7)" truncate>
            {owner.role}
          </Text>
        </Box>
      </Group>

      <Group
        gap={8}
        mt={16}
        pt={16}
        wrap="nowrap"
        style={{ borderTop: "1px solid rgba(255,255,255,0.18)" }}
      >
        <BuildingsIcon size={15} color="rgba(255,255,255,0.7)" />
        <Text fz="13px" fw={600} truncate>
          {view.unitName}
        </Text>
      </Group>
    </Box>
  );
}

/** Priority read as a 5-segment urgency meter (one per WorkPriority level). */
function PriorityCard({ view }: { view: CaseView }) {
  const meter = PRIORITY_METER[view.priority];
  return (
    <Paper withBorder radius={SURFACE_RADIUS} p={20}>
      <Group gap={9} align="center" wrap="nowrap">
        <SectionLabel>Priority</SectionLabel>
        <Box style={{ flex: 1 }} />
        <StatusPill fg={meter.fg} bg={meter.bg} fz="11px">
          {meter.label}
        </StatusPill>
      </Group>
      <Group gap={5} mt={14} wrap="nowrap">
        {[0, 1, 2, 3, 4].map((i) => (
          <Box
            key={i}
            h={8}
            style={{
              flex: 1,
              borderRadius: 4,
              background: i < meter.level ? meter.bar : tokens.line,
            }}
          />
        ))}
      </Group>
      <Text fz="12px" fw={600} mt={12} c={tokens.muted2}>
        {meter.note}
      </Text>
    </Paper>
  );
}

/**
 * Who is on this case. Three at a glance, the rest one click away in place —
 * People lives here in the rail, never as a tab in the work card.
 */
function PeopleBrief({ view }: { view: CaseView }) {
  const [expanded, setExpanded] = useState(false);
  const brief = expanded ? view.people : view.people.slice(0, 3);
  const hidden = view.people.length - 3;
  return (
    <Paper withBorder radius={SURFACE_RADIUS} p={20}>
      <Group gap={9} align="center" wrap="nowrap">
        <SectionLabel>People</SectionLabel>
        <Box style={{ flex: 1 }} />
        <MonoText fz="12px" fw={700} c={tokens.muted}>
          {view.people.length}
        </MonoText>
      </Group>
      {brief.length === 0 ? (
        <Text fz="13px" c="dimmed" mt={14}>
          No one is assigned to this case yet.
        </Text>
      ) : (
        <Stack gap={12} mt={14}>
          {brief.map((person) => (
            <Group key={person.id} gap={11} wrap="nowrap">
              <Avatar
                color={person.color}
                radius="xl"
                size={30}
                styles={{ placeholder: { fontSize: 10, fontWeight: 700 } }}
              >
                {person.initials}
              </Avatar>
              <Box style={{ minWidth: 0, flex: 1 }}>
                <Text fz="13px" fw={600} c={tokens.ink} truncate>
                  {person.name}
                </Text>
                <Text fz="11px" c={tokens.muted} truncate>
                  {person.role}
                </Text>
              </Box>
            </Group>
          ))}
        </Stack>
      )}
      {hidden > 0 ? (
        <Button
          fullWidth
          variant="default"
          size="sm"
          mt={16}
          onClick={() => setExpanded((open) => !open)}
        >
          {expanded ? "Show fewer" : `View all ${view.people.length} people`}
        </Button>
      ) : null}
    </Paper>
  );
}

/**
 * Right-hand context rail: where the case stands and who owns it — status,
 * owner/unit, priority, people. Progress lives once, in the stats tiles above
 * it; the case commands live once, in the page toolbar.
 */
export function InsightsRail({ view }: InsightsRailProps) {
  return (
    <Stack gap={12}>
      <StatusCard view={view} />
      <OwnerCard view={view} />
      <PriorityCard view={view} />
      <PeopleBrief view={view} />
    </Stack>
  );
}
