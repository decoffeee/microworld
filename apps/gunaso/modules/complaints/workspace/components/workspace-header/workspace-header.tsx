"use client";

import Link from "next/link";

import {
  Anchor,
  Badge,
  CopyButton,
  Group,
  Stack,
  Text,
  Title,
  Tooltip,
} from "@peppermint/ui";
import { ArrowLeftIcon, CheckIcon, CopySimpleIcon } from "@peppermint/ui/icons";

import { BsDate, ComplaintStatusMenu } from "@/components";

import type { WorkspaceHeaderProps } from "./workspace-header.types";

/**
 * The workspace header — the same facts on all seven tabs.
 *
 * **The question:** which complaint am I looking at, what state is it in, and
 * where can it go from here?
 *
 * It never moves and never changes shape between tabs, which is what lets an
 * operator switch tabs without re-reading the top of the page. That constancy is
 * the whole design: the tabs are seven angles on one record, not seven pages.
 *
 * **One meta line.** The ticket and the registration fact used to be loose text
 * that wrapped onto two or three lines at ordinary widths, so the header's
 * height changed with the length of a username. They are now two badges on a
 * single `nowrap` row: the registration date lives *inside* the Registered
 * badge rather than trailing after it, because the date is what "registered"
 * means here — not a separate fact standing next to it.
 *
 * The public ID is monospace and copyable because it is read down a phone line
 * and transcribed back. A draft has no ID at all — not a placeholder, because a
 * string shaped like an ID that is not one is the exact failure the
 * dictation-safe alphabet exists to prevent.
 *
 * **The status is the header's one lever, and it sits at the right edge.** It
 * used to be a chip in the corner with its moves three cards down the Overview
 * tab, which meant every status change cost a scroll and a hunt; then it sat
 * third in the meta row, shoulder to shoulder with the two badges. Both facts
 * and the control that changes them in one line is what DESIGN.md §1.9 is
 * about: `justify="space-between"` puts the record's facts on the left and the
 * act on the right, so position tells them apart before shape has to.
 *
 * `ComplaintStatusMenu` is shaped as a button, not a pill, for the same reason
 * — and where no move is legal it falls back to the plain chip rather than a
 * dead control. Its items carry the full consequence sentence, the same string
 * the confirmation shows.
 */
export function WorkspaceHeader({ complaint }: WorkspaceHeaderProps) {
  return (
    <Stack gap="xs">
      <Anchor component={Link} href="/registry" size="xs">
        <Group gap={4} wrap="nowrap">
          <ArrowLeftIcon size={12} />
          Registry
        </Group>
      </Anchor>

      <Stack gap={6} style={{ minWidth: 0 }}>
        <Title order={1} size="h3">
          {complaint.title}
        </Title>

        {/* Facts on the left, the one lever on the right.

            The status button used to sit third in this row, immediately after
            two badges — a control shoulder to shoulder with the facts it acts
            on, which is the arrangement DESIGN.md §1.9 asks us to avoid. Pushed
            to the far edge it reads as the header's action corner, the place
            every other page in this app puts its levers, and the eye stops
            having to tell button from badge by shape alone. */}
        <Group gap="xs" justify="space-between" wrap="nowrap">
          <Group gap="xs" style={{ minWidth: 0 }} wrap="nowrap">
            {complaint.publicId ? (
              <Badge
                color="gray"
                radius="sm"
                rightSection={<CopyTicket value={complaint.publicId} />}
                size="lg"
                styles={{ label: { fontFamily: "monospace", fontWeight: 500 } }}
                variant="default"
              >
                {complaint.publicId}
              </Badge>
            ) : (
              <Badge color="gray" radius="sm" size="lg" variant="light">
                Not registered
              </Badge>
            )}

            {/* A bordered `Group`, not a `Badge`. Badge renders its children
              inside a `<span>` with `white-space: nowrap` and a fixed height —
              a multi-segment fact with a nested date component in it is neither
              a valid content model (block inside inline) nor a shape Badge is
              built to hold. This is the same pill, made of the right elements. */}
            <Group
              gap={6}
              px={9}
              py={3}
              style={{
                border: "1px solid var(--mantine-color-default-border)",
                borderRadius: "var(--mantine-radius-sm)",
                minWidth: 0,
              }}
              wrap="nowrap"
            >
              {complaint.registeredAt ? (
                <>
                  <Text fw={600} fz="xs">
                    Registered
                  </Text>
                  <BsDate
                    ad={complaint.registeredAt.ad}
                    bs={complaint.registeredAt.bs}
                    size="xs"
                    variant="inline"
                  />
                  <Text c="dimmed" fz="xs" truncate>
                    by {complaint.registeredBy}
                  </Text>
                </>
              ) : (
                <Text c="dimmed" fz="xs" truncate>
                  Drafted by {complaint.createdBy}
                </Text>
              )}
            </Group>
          </Group>

          <ComplaintStatusMenu
            complaintId={complaint.id}
            isDraft={!complaint.isRegistered}
            size="sm"
            status={complaint.status}
          />
        </Group>
      </Stack>
    </Stack>
  );
}

/** The copy affordance, inside the ticket badge where the ID already is. */
function CopyTicket({ value }: { value: string }) {
  return (
    <CopyButton value={value}>
      {({ copied, copy }) => (
        <Tooltip label={copied ? "Copied" : "Copy the complaint ID"} withArrow>
          <Anchor
            aria-label="Copy the complaint ID"
            component="button"
            display="flex"
            onClick={copy}
            type="button"
          >
            {copied ? <CheckIcon size={12} /> : <CopySimpleIcon size={12} />}
          </Anchor>
        </Tooltip>
      )}
    </CopyButton>
  );
}
