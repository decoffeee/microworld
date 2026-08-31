"use client";

import { useParams } from "next/navigation";
import { useState } from "react";

import {
  Box,
  Button,
  Center,
  Grid,
  Group,
  Loader,
  Paper,
  SimpleGrid,
  Stack,
  Text,
} from "@peppermint/ui";
import {
  FileTextIcon,
  MapPinIcon,
  NotePencilIcon,
  PencilIcon,
} from "@peppermint/ui/icons";

import { useSessionUser } from "@/modules/core/auth";
import { CHANNEL_LABELS } from "@/modules/core/registry";

import {
  ComplainantPanel,
  FactGrid,
  HandoffCard,
  StagePanel,
  SummaryEditor,
} from "./components";
import { useComplaint, useUpdateStaffSummary } from "../../workspace.hooks";
import type {
  NarrativeCardProps,
  ProvenanceCardProps,
  ProvenanceRowProps,
  SectionCardProps,
  StaffSummaryCardProps,
} from "./overview.types";

/**
 * The Overview tab — the workspace's default landing panel.
 *
 * **The question:** what is this complaint, how far has it got, and what has to
 * happen next?
 *
 * Three columns. The **last one is the journey** — the five stages read top to
 * bottom, the outstanding one explaining itself, and the moves that shift it
 * grouped by direction underneath. The **first two are the record**: six stat
 * tiles across the top, then the narrative, the staff summary, the provenance,
 * the classification/forwarding pair and the complainant.
 *
 * That split is the page's argument. Everything on the left is what this
 * complaint *is*; everything on the right is where it *stands* and what may be
 * done about it. A reader who wants one of those never has to sift the other.
 *
 * Reads `useParams()` directly rather than taking `{ complaintId }` as a prop
 * — `WorkspaceTabPanelProps` describes what the `app/` route *could* pass,
 * but this component matches `ModuleRegistryEdit`'s convention of reading the
 * segment param itself, so a route file stays a bare re-export with no prop
 * threading. `useComplaint` dedupes onto the same request `WorkspaceShell`
 * already made — see `workspace.hooks.ts`.
 *
 * ## What this page is careful not to do
 *
 * - It renders **no status chip**. The header carries the fact; `StagePanel`
 *   carries the levers, and DESIGN.md §1.9 is explicit that a fact and the
 *   action that changes it must not be styled the same way twice on one screen.
 * - It never builds a status picker from the `ComplaintStatus` enum.
 *   `complaintMovesFor` is the only source of legal moves, and `StagePanel`
 *   sends the three stages a *form* owns to that form rather than offering a
 *   button that would set the status without doing the work.
 * - It never renders an identity-reveal control for anyone but an
 *   administrator, and that control is *absent* rather than disabled for
 *   everyone else — see `ComplainantPanel`.
 *
 * ## Output contract
 *
 * - **Loading** — owned by `WorkspaceShell`; this panel does not mount until
 *   the complaint has already landed. The narrow re-check below is a defensive
 *   fallback for the moment React Query's cache is technically still settling.
 *   `StagePanel` and `HandoffCard` own the states of their own reads.
 * - **Request-failed** — owned by `WorkspaceShell` (the retry/back panel).
 * - **Empty** — N/A; every field here has a defined empty rendering, never a
 *   missing section.
 * - **No-results** — N/A; this is a record view, not a list.
 * - **Permission-denied** — N/A for the page itself; the one permission
 *   boundary inside it is the identity-reveal link, handled by absence.
 * - **Read-only** — a draft's narrative is editable elsewhere
 *   (`/registry/{id}/edit`), never here; `StagePanel` offers a draft one
 *   gateway and no status buttons at all.
 * - **Archived** — N/A; a soft-deleted complaint 404s at `WorkspaceShell`.
 * - **Conflicting edits** — the summary edit and every status move are
 *   reason-gated, server-validated mutations through `useAppMutation`; a stale
 *   write surfaces as that mutation's own error notification.
 */
export function WorkspaceOverview() {
  const { id } = useParams<{ id: string }>();
  const { data: complaint } = useComplaint(id);
  const user = useSessionUser();

  const [editingSummary, setEditingSummary] = useState(false);

  const updateSummary = useUpdateStaffSummary(id);

  // Defensive only — see the "Loading" note above. `WorkspaceShell` never
  // mounts this panel before the complaint is in cache.
  if (!complaint) {
    return (
      <Center mih={160}>
        <Loader aria-label="Loading the complaint" size="sm" />
      </Center>
    );
  }

  const isDraft = !complaint.publicId;

  return (
    <>
      {/* One step down from the default `md` everywhere the page divides
          itself — column gap, row stack, card grid. The whole tab is a record
          being read side by side with the panel that moves it, so what matters
          is how much of it lands in one screen; 16px between cards that already
          carry a border was spending that on air the border already provides. */}
      <Grid gap="sm">
        {/* Two of three: what this complaint is. */}
        <Grid.Col span={{ base: 12, lg: 8 }}>
          <Stack gap="sm">
            <FactGrid complaint={complaint} />

            <SimpleGrid cols={{ base: 1, md: 2 }} spacing="sm">
              <NarrativeCard description={complaint.description} />
              <StaffSummaryCard
                summary={complaint.staffSummary}
                onEdit={() => setEditingSummary(true)}
              />
              <ProvenanceCard
                sourceChannel={complaint.sourceChannel}
                sourceReference={complaint.sourceReference}
                verificationNote={complaint.verificationNote}
              />
              <HandoffCard
                classificationId={complaint.classificationId}
                complaintId={complaint.id}
                isDraft={isDraft}
              />
              <ComplainantPanel
                complaintId={complaint.id}
                identity={complaint.identity}
                isAdministrator={Boolean(user?.isSuperuser)}
              />
            </SimpleGrid>
          </Stack>
        </Grid.Col>

        {/* One of three: where it stands, and how to move it. */}
        <Grid.Col span={{ base: 12, lg: 4 }}>
          <StagePanel complaint={complaint} />
        </Grid.Col>
      </Grid>

      <SummaryEditor
        currentSummary={complaint.staffSummary}
        opened={editingSummary}
        onClose={() => setEditingSummary(false)}
        onSubmit={async (values) => {
          await updateSummary.mutateAsync({
            summary: values.summary,
            reason: values.reason,
          });
        }}
      />
    </>
  );
}

/**
 * A card with an icon and a tone in its heading.
 *
 * The heading is `xs` and uppercase, matching the stat tiles' labels, so the
 * page has one heading scale rather than two. The tone is the *subject* of the
 * card, not decoration: the narrative is the complainant's, the summary is the
 * office's, provenance is where it came from. It colours the heading and never
 * the card — a tinted surface would read as a state the card is in.
 *
 * `md` padding, `sm` under the heading. The gaps *between* cards stay a step
 * down at `sm` — that is what keeps the tab landing in one screen — but the
 * inside of a card is where the eye actually rests, and at `sm` all round the
 * text sat on the border. Roomier inside than out is the right asymmetry: the
 * border already separates the cards, so the air is better spent on the
 * reading.
 */
function SectionCard({ icon, title, tone, children }: SectionCardProps) {
  return (
    <Paper p="md" radius="sm" withBorder>
      <Group c={tone} gap={6} mb="sm" wrap="nowrap">
        <Box aria-hidden>{icon}</Box>
        <Text fw={600} fz="xs" tt="uppercase">
          {title}
        </Text>
      </Group>
      {children}
    </Paper>
  );
}

/** The complainant's account, frozen at registration — never editable here. */
function NarrativeCard({ description }: NarrativeCardProps) {
  return (
    <SectionCard
      icon={<FileTextIcon size={12} weight="fill" />}
      title="The account · frozen at registration"
      tone="indigo"
    >
      <Text size="sm" style={{ lineHeight: 1.55, whiteSpace: "pre-wrap" }}>
        {description}
      </Text>
    </SectionCard>
  );
}

/** The one narrative field the office may still revise, and why. */
function StaffSummaryCard({ summary, onEdit }: StaffSummaryCardProps) {
  return (
    <SectionCard
      icon={<NotePencilIcon size={12} weight="fill" />}
      title="Staff summary · the one field still editable"
      tone="blue"
    >
      <Text size="sm">{summary}</Text>
      <Button
        leftSection={<PencilIcon aria-hidden size={14} />}
        mt="sm"
        size="xs"
        variant="default"
        onClick={onEdit}
      >
        Edit summary (reason required)
      </Button>
    </SectionCard>
  );
}

/** Where this complaint came from, and how it was checked. */
function ProvenanceCard({
  sourceChannel,
  sourceReference,
  verificationNote,
}: ProvenanceCardProps) {
  return (
    <SectionCard
      icon={<MapPinIcon size={12} weight="fill" />}
      title="Provenance"
      tone="grape"
    >
      <Stack gap={6}>
        <ProvenanceRow
          label="Source channel"
          value={CHANNEL_LABELS[sourceChannel]}
        />
        <ProvenanceRow label="Source reference" value={sourceReference} />
        <ProvenanceRow label="Verification note" value={verificationNote} />
      </Stack>
    </SectionCard>
  );
}

function ProvenanceRow({ label, value }: ProvenanceRowProps) {
  return (
    <Group gap="sm" wrap="nowrap">
      <Text c="dimmed" miw={130} size="xs">
        {label}
      </Text>
      <Text size="sm">{value || "—"}</Text>
    </Group>
  );
}
