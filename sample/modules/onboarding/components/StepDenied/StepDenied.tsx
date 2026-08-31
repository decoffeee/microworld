"use client";

import { Alert, Button, Group, Stack, Text } from "@peppermint/ui";
import { LockKeyIcon } from "@phosphor-icons/react/dist/csr/LockKey";

import { SECTION_PERMISSION_BASE } from "@/lib/profiles";
import { MonoText } from "@/components";
import type { StepDeniedProps } from "./StepDenied.types";

/**
 * What a step becomes when the actor lacks authority to complete it.
 *
 * This is an expected outcome, not an error. The `profiles` module enforces its
 * permission keys on every action including reads, and only `/me/biography/` is
 * authorized by ownership — so writing your own name, photo or contact needs a
 * role binding an ordinary employee often does not hold. The person in front of
 * the screen cannot fix that, and cannot proceed either, so the honest move is
 * to say who can and let them past.
 *
 * The permission key is shown deliberately: it is the exact string an
 * administrator needs to grant, and asking a user to relay "it didn't work"
 * wastes a round trip.
 */
export function StepDenied({ step, onContinue }: StepDeniedProps) {
  const key = step.segment
    ? `${SECTION_PERMISSION_BASE[step.segment]}.create`
    : null;

  return (
    <Stack gap="md">
      <Alert
        variant="light"
        color="gray"
        icon={<LockKeyIcon size={16} aria-hidden />}
        title="Your account can't set this yet"
      >
        <Stack gap="xs">
          <Text size="sm">
            Your administrator needs to grant your account permission before you
            can fill this in. Everything else still works — you can carry on and
            add this later from your profile.
          </Text>
          {key ? (
            <Text size="xs" c="dimmed">
              Permission needed: <MonoText>{key}</MonoText>
            </Text>
          ) : null}
        </Stack>
      </Alert>

      <Group justify="flex-end">
        <Button color="brand" onClick={onContinue}>
          Continue
        </Button>
      </Group>
    </Stack>
  );
}
