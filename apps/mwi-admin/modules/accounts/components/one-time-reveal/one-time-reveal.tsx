"use client";

import {
  ActionIcon,
  Alert,
  Button,
  Code,
  CopyButton,
  Group,
  Stack,
  Text,
  Tooltip,
} from "@peppermint/ui";
import { CheckIcon, CopySimpleIcon, WarningIcon } from "@peppermint/ui/icons";

import { TEMP_PASSWORD_ONE_SHOT } from "../../accounts.constants";
import type { OneTimeRevealProps } from "./one-time-reveal.types";

/**
 * The temporary password, in the one moment it exists to be read.
 *
 * ## Why this is its own component
 *
 * Two call sites need the identical panel — `create` and `reset-password`
 * both return `{ temporary_password? }` under the same rule (`authenticate`
 * §4: present only when the server generated it, absent otherwise, and never
 * re-fetchable). A shared component is what keeps "shown exactly once" from
 * quietly drifting into two different UIs the day one of them gets a tweak.
 * It is the same reasoning `core/auth`'s `MfaEnrolPanel` is built on, for the
 * same one-shot-secret shape.
 *
 * ## Never a toast
 *
 * The requirements are explicit and the reasoning is concrete: a toast can be
 * missed, and once missed there is no way to see the value again — this is
 * the one credential in the whole app that cannot be re-fetched. So this
 * renders as a held-open panel with an explicit acknowledgement action
 * (`onDone`), never as a notification that times out on its own.
 *
 * ## Copy-to-clipboard is keyboard-operable
 *
 * `CopyButton`'s render prop wraps an `ActionIcon`, which is a real `<button>`
 * — Tab reaches it and Enter/Space activates it, with no custom key handling
 * needed. The password itself sits in `Code`, a fixed-width token meant to be
 * read character by character rather than selected by dragging.
 *
 * ### Output contract
 *
 * It renders one value it was handed. Every other state belongs to whatever
 * fetched it — this panel cannot itself be loading, empty, or failed.
 */
export function OneTimeReveal({ password, onDone }: OneTimeRevealProps) {
  return (
    <Stack gap="md">
      {/* `ink`, not `red` — a procedural reminder, not a failure. `red` is
          reserved for bad news (`decisions.md` §1); nothing has gone wrong
          here, and this account can always be reset again if the password
          is lost. */}
      <Alert
        color="ink"
        icon={<WarningIcon size={16} />}
        p="xs"
        radius="sm"
        variant="light"
      >
        <Text inherit>{TEMP_PASSWORD_ONE_SHOT}</Text>
      </Alert>

      <Group gap={6} wrap="nowrap">
        <Code
          style={{
            flex: 1,
            fontSize: "var(--mantine-font-size-md)",
            wordBreak: "break-all",
          }}
        >
          {password}
        </Code>

        <CopyButton timeout={2000} value={password}>
          {({ copied, copy }) => (
            <Tooltip label={copied ? "Copied" : "Copy the password"} withArrow>
              <ActionIcon
                aria-label="Copy the temporary password"
                color={copied ? "ink" : "gray"}
                onClick={copy}
                size="lg"
                variant="subtle"
              >
                {copied ? (
                  <CheckIcon size={16} />
                ) : (
                  <CopySimpleIcon size={16} />
                )}
              </ActionIcon>
            </Tooltip>
          )}
        </CopyButton>
      </Group>

      {/* A labelled action, not an icon — this is the panel's only exit, and
          "I have saved it" has to be read, not guessed at from a glyph. */}
      <Group justify="flex-end">
        <Button onClick={onDone}>I have saved it — close</Button>
      </Group>
    </Stack>
  );
}
