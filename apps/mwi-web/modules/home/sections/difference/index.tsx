"use client";

import { Paper, SimpleGrid, Stack, Text, ThemeIcon } from "@peppermint/ui";
import {
  ArrowUUpLeftIcon,
  HeadsetIcon,
  SealCheckIcon,
  TruckIcon,
} from "@peppermint/ui/icons";
import type { Icon } from "@peppermint/ui/icons";

import { Reveal } from "@/components/Reveal";
import { Section, SectionHeading } from "@/components/Section";
import { GRID, MEDIA, SPACING } from "@/config/theme/tokens";

interface DifferenceItem {
  icon: Icon;
  /** Mantine palette key for this card's ThemeIcon. */
  color: string;
  title: string;
  description: string;
  /** Inverted card — used to anchor the row on the first item. */
  dark?: boolean;
}

const DIFFERENCES: DifferenceItem[] = [
  {
    icon: TruckIcon,
    color: "orange",
    title: "Free shipping all over Kathmandu",
    description:
      "Every order inside the valley ships on us, hand-delivered by our own riders.",
    dark: true,
  },
  {
    icon: SealCheckIcon,
    color: "teal",
    title: "100% Genuine products",
    description:
      "Sourced from authorised distributors only, with the warranty paperwork to prove it.",
  },
  {
    icon: ArrowUUpLeftIcon,
    color: "grape",
    title: "Easy return policy",
    description:
      "Changed your mind or got the wrong fit? Send it back — no maze of conditions.",
  },
  {
    icon: HeadsetIcon,
    color: "blue",
    title: "Free product consultation",
    description:
      "Talk to someone who actually uses this gear before you spend a rupee on it.",
  },
];

function DifferenceCard({ item }: { item: DifferenceItem }) {
  const ItemIcon = item.icon;

  return (
    <Paper
      bg={item.dark ? "black" : "gray.0"}
      c={item.dark ? "var(--mantine-color-white)" : undefined}
      withBorder
      h="100%"
      mih={MEDIA.differenceCardH}
      p={{ base: "lg", lg: "xl" }}
    >
      {/* The icon sits at the top and the copy at the bottom, so the card
          reads top-to-bottom over its full height instead of bunching up. */}
      <Stack h="100%" gap={SPACING.stackGap} justify="space-between">
        <ThemeIcon size={52} radius={0} variant="light" color={item.color}>
          <ItemIcon size={26} />
        </ThemeIcon>

        <Stack gap="sm">
          <Text fz={{ base: "md", lg: "lg" }} lh={1.3}>
            {item.title}
          </Text>

          <Text size="xs" opacity={item.dark ? 0.6 : 0.7} lh={1.6}>
            {item.description}
          </Text>
        </Stack>
      </Stack>
    </Paper>
  );
}

export function HomeDifference() {
  return (
    <Section>
      <SectionHeading
        title="The microworld difference."
        subtitle="Why people keep coming back to us."
      />

      <SimpleGrid
        cols={{ base: 1, sm: 2, lg: 4 }}
        spacing={GRID.spacing}
        my={SPACING.blockMy}
      >
        {DIFFERENCES.map((item, idx) => (
          <Reveal key={item.title} index={idx}>
            <DifferenceCard item={item} />
          </Reveal>
        ))}
      </SimpleGrid>
    </Section>
  );
}
