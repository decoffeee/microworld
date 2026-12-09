"use client";

import { Button, Center, Stack, Text } from "@peppermint/ui";
import { ArrowClockwiseIcon } from "@peppermint/ui/icons";

interface LoadErrorProps {
  /** What could not be loaded, as a sentence. */
  message: string;
  onRetry: () => void;
  /** True while the retry is in flight. */
  retrying?: boolean;
}

/** A failed read: a short message and a way to try again. */
export function LoadError({
  message,
  onRetry,
  retrying = false,
}: LoadErrorProps) {
  return (
    <Center py="xl" mih={240}>
      <Stack align="center" gap="sm" role="alert">
        <Text c="dimmed">{message}</Text>
        <Button
          variant="light"
          size="xs"
          leftSection={<ArrowClockwiseIcon aria-hidden />}
          loading={retrying}
          onClick={onRetry}
        >
          Try again
        </Button>
      </Stack>
    </Center>
  );
}
