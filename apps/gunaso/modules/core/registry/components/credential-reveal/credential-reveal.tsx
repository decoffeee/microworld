"use client";

import { useState } from "react";

import {
  Alert,
  Button,
  Checkbox,
  CopyButton,
  Divider,
  Group,
  Modal,
  Paper,
  Stack,
  Text,
  Title,
} from "@peppermint/ui";
import { CheckIcon, CopySimpleIcon, WarningIcon } from "@peppermint/ui/icons";

import type {
  CopyRowProps,
  CredentialRevealProps,
} from "./credential-reveal.types";

/**
 * The blocking credential reveal — the single moment the tracking credential is
 * ever visible.
 *
 * No endpoint reissues or recovers it. If the operator closes this without
 * writing it down, the complainant has no way to track their complaint and
 * nothing can put that right. Every property of this dialog follows from that
 * one fact:
 *
 * - `closeOnClickOutside`, `closeOnEscape` and `withCloseButton` are all off.
 *   There is no accidental dismissal, because there is no recovery from one.
 * - `onClose` is a no-op. The only way out is the acknowledgement.
 * - The Continue button stays disabled until the operator explicitly states they
 *   have recorded it and handed it over — a checkbox, not a countdown, because
 *   the claim is about what they did, not how long they looked.
 *
 * This is the one place in the module where friction is the feature
 * (DESIGN.md §1.5, §1.10).
 */
export function CredentialReveal({
  result,
  onAcknowledge,
}: CredentialRevealProps) {
  const [acknowledged, setAcknowledged] = useState(false);

  const handlePrint = () => window.print();

  return (
    <Modal
      centered
      closeOnClickOutside={false}
      closeOnEscape={false}
      opened={result !== null}
      size="lg"
      title={null}
      withCloseButton={false}
      // The theme zeroes modal body padding app-wide; padding is restored on the
      // structural wrapper below, never through the modal's own `styles`.
      onClose={() => {
        /* Intentionally inert — acknowledgement is the only exit. */
      }}
    >
      {result && (
        <Stack gap="lg" p="lg">
          <Stack gap={4}>
            <Title order={3} size="h4">
              Complaint registered
            </Title>
            <Text c="dimmed" size="sm">
              This is the only time the tracking credential will ever be shown.
            </Text>
          </Stack>

          <Paper p="md" radius="sm" withBorder>
            <Stack gap="md">
              <CopyRow
                hint="Safe to dictate — the alphabet excludes I, L, O and U."
                label="Public Complaint ID"
                value={result.publicId}
              />
              <Divider />
              <CopyRow
                hint="Hyphens and case are presentation only."
                label="Tracking credential"
                value={result.trackingCredential}
              />
            </Stack>
          </Paper>

          <Alert
            color="red"
            icon={<WarningIcon aria-hidden size={16} />}
            title="It cannot be shown again"
            variant="light"
          >
            No endpoint retrieves, reissues, or recovers this credential. If it
            is lost, the complainant has no way to track this complaint. Give it
            to them now, in writing.
          </Alert>

          <Group justify="space-between">
            <Button size="xs" variant="default" onClick={handlePrint}>
              Print handout
            </Button>
            <Text c="dimmed" size="xs">
              Registered by {result.registeredBy} · {result.registeredAtBs} (
              {result.registeredAtAd})
            </Text>
          </Group>

          <Divider />

          <Checkbox
            checked={acknowledged}
            label="I have recorded the credential and given it to the complainant."
            size="sm"
            onChange={(event) => setAcknowledged(event.currentTarget.checked)}
          />

          <Button disabled={!acknowledged} fullWidth onClick={onAcknowledge}>
            Continue to the complaint
          </Button>
        </Stack>
      )}
    </Modal>
  );
}

/** One disclosed value: the value itself, how to read it, and a copy control. */
function CopyRow({ label, value, hint }: CopyRowProps) {
  return (
    <Group align="flex-start" justify="space-between" wrap="nowrap">
      <Stack gap={2} miw={0}>
        <Text c="dimmed" fz={11} tt="uppercase">
          {label}
        </Text>
        {/* Monospace with its dashes intact: this gets read down a phone line
            and transcribed back by hand. */}
        <Text
          ff="monospace"
          fw={600}
          fz="lg"
          style={{ letterSpacing: "0.04em" }}
        >
          {value}
        </Text>
        <Text c="dimmed" size="xs">
          {hint}
        </Text>
      </Stack>

      <CopyButton value={value}>
        {({ copied, copy }) => (
          <Button
            aria-label={`Copy ${label}`}
            leftSection={
              copied ? (
                <CheckIcon aria-hidden size={14} />
              ) : (
                <CopySimpleIcon aria-hidden size={14} />
              )
            }
            size="xs"
            style={{ flexShrink: 0 }}
            variant={copied ? "light" : "default"}
            onClick={copy}
          >
            {copied ? "Copied" : "Copy"}
          </Button>
        )}
      </CopyButton>
    </Group>
  );
}
