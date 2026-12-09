"use client";

import { Button, Group, List, Stack, Text, modals } from "@peppermint/ui";

import { Mono } from "@/components";

import type { OverlapDialogInput } from "./OverlapDialog.types";

/**
 * `PROMOTIONS_CAMPAIGN_OVERLAP` — a variant may sit in at most one published
 * campaign over any overlapping window. The refusal is structural, not
 * transient, so it is a dialog that stays until read, not a toast that fades
 * (same reasoning as the products module's `openBlockedDialog`).
 *
 * The server's sentences are printed **whole** and in the order sent: they are
 * prose (`"ZEP-G14-16 is in DASHAIN-SALE"`), and the page highlights the
 * matching deal rows from their leading SKU as well.
 *
 * Output contract: loading, empty, request-failed, pending-mutation and
 * permission-denied are N/A — this is a static message about a refusal that
 * already happened; the only control is the dismiss button.
 *
 * `zIndex` sits above a plain `Modal` — the add-deal form can still be open
 * underneath when this raises.
 */
export function openOverlapDialog({
  sentences,
  attempt,
}: OverlapDialogInput): void {
  modals.open({
    title: "These deals overlap another campaign",
    zIndex: 400,
    children: (
      // The shared theme renders modal bodies edge-to-edge — padding restored
      // on a wrapper, never via the modal's own `styles`.
      <Stack gap="sm" p="md">
        <Text size="sm">
          Couldn&apos;t {attempt}. A variant can be in only one published
          campaign at a time:
        </Text>
        {sentences.length > 0 ? (
          <List size="sm" spacing={4}>
            {sentences.map((sentence) => (
              <List.Item key={sentence}>
                <Mono>{sentence}</Mono>
              </List.Item>
            ))}
          </List>
        ) : null}
        <Text c="dimmed" size="xs">
          Remove the variant from one of the two campaigns, or move the dates so
          they no longer overlap, then try again.
        </Text>
        <Group justify="flex-end">
          <Button onClick={() => modals.closeAll()} size="xs">
            Got it
          </Button>
        </Group>
      </Stack>
    ),
  });
}
