"use client";

import Link from "next/link";

import { Button, Center, Group, Stack, Text } from "@peppermint/ui";

import { Section } from "@/components/Section";
import { SPACING, TYPE } from "@/config/theme/tokens";

/**
 * The 404 body: what happened, and the two ways back into the catalogue.
 * Static copy with no data, so loading, empty and error states are N/A; no
 * props, so no `.types.ts`.
 */
export function NotFoundView() {
  return (
    <Section variant="page">
      <Center mih={400} py={SPACING.headerPy}>
        <Stack align="center" gap="md" ta="center">
          <Text component="h1" fz={TYPE.pageTitle} fw={700} m={0}>
            page not found
          </Text>
          <Text size="lg" c="dimmed">
            The page you were looking for does not exist or has moved.
          </Text>
          <Group justify="center" gap="sm" mt="sm">
            <Button component={Link} href="/" variant="light">
              Go to the home page
            </Button>
            <Button component={Link} href="/explore" variant="default">
              Explore products
            </Button>
          </Group>
        </Stack>
      </Center>
    </Section>
  );
}
