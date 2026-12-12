"use client";

import {
  ActionIcon,
  Box,
  Image,
  Paper,
  SimpleGrid,
  Skeleton,
  Text,
} from "@peppermint/ui";
import { ArrowUpRightIcon } from "@peppermint/ui/icons";

import Link from "next/link";
import { Reveal } from "@/components/Reveal";
import { Section, SectionHeading } from "@/components/Section";
import { GRID, MEDIA, SPACING } from "@/config/theme/tokens";
import { toFeaturedCollection, useCollections } from "@/modules/content";
import type { FeaturedCollection } from "@/modules/featured/types";
import { FEATURED_COLLECTIONS } from "@/modules/featured/types";

import styles from "./featured.module.css";

function FeaturedCardSkeleton() {
  return (
    <Paper withBorder pos="relative">
      <Box p="lg">
        <Skeleton h={16} w={100} />
        <Skeleton h={32} w="100%" mt="md" />
      </Box>
      <Skeleton h={MEDIA.featuredImageH} mb="xl" />
    </Paper>
  );
}

function FeaturedCardContent({ card }: { card: FeaturedCollection }) {
  return (
    <Paper
      component={Link}
      href={`/featured/${card.slug}`}
      className={styles.card}
      display="block"
      bg={card.cardBgImage}
      bgsz={card.cardBgImage ? "cover" : undefined}
      withBorder
      pos="relative"
      style={{ color: "inherit", textDecoration: "none" }}
    >
      <Box p={{ base: "md", lg: "lg" }}>
        <Text size="sm" c={card.textColor}>
          {card.label}
        </Text>
        <Text
          fz={{ base: "1.25rem", lg: "1.5rem" }}
          lh={1.2}
          mt="md"
          c={card.textColor}
        >
          {card.cardTitle}
        </Text>
      </Box>

      {card.cardImage && (
        <Image
          mb="xl"
          fit="cover"
          h={MEDIA.featuredImageH}
          src={card.cardImage}
          alt={card.cardTitle}
        />
      )}

      {!card.cardImage && <Box h={MEDIA.featuredImageH} mb="xl" />}

      <ActionIcon
        component="div"
        size="lg"
        color={card.actionColor}
        pos="absolute"
        bottom={16}
        right={16}
      >
        <ArrowUpRightIcon weight="bold" />
      </ActionIcon>
    </Paper>
  );
}

export function HomeFeatured() {
  const { data: liveCollections, isLoading } = useCollections();

  /** The built-in cards stand in when nothing is published or the read fails. */
  const collections =
    liveCollections && liveCollections.length > 0
      ? liveCollections.map(toFeaturedCollection)
      : FEATURED_COLLECTIONS;

  return (
    <Section>
      <SectionHeading
        size="statement"
        title={
          <>
            Check what&rsquo;s featured in our store
            <br /> currently. Good Deals? Good Techs? Yeah we got you covered!
          </>
        }
      />

      <SimpleGrid
        cols={GRID.featuredCols}
        spacing={GRID.spacing}
        my={SPACING.blockMy}
      >
        {isLoading
          ? FEATURED_COLLECTIONS.map((card, idx) => (
              <Reveal key={card.slug} index={idx}>
                <FeaturedCardSkeleton />
              </Reveal>
            ))
          : collections.map((card, idx) => (
              <Reveal key={card.slug} index={idx}>
                <FeaturedCardContent card={card} />
              </Reveal>
            ))}
      </SimpleGrid>
    </Section>
  );
}
