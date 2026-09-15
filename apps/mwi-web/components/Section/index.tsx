"use client";

import { Container, Group, Text } from "@peppermint/ui";
import type { ContainerProps } from "@peppermint/ui";

import { Reveal } from "@/components/Reveal";
import { SPACING, TYPE } from "@/config/theme/tokens";

interface SectionProps extends ContainerProps {
  /**
   * "section" — full page section rhythm, as used by the home sections.
   * "page"    — listing page shell (explore, featured collection).
   */
  variant?: "section" | "page";
}

/**
 * Page/section shell. Wraps the themed Container (1440 max) and applies the
 * home module's vertical rhythm so every page starts and ends on the same
 * baseline.
 */
export function Section({
  variant = "section",
  children,
  ...props
}: SectionProps) {
  return (
    <Container
      py={variant === "section" ? SPACING.sectionPy : SPACING.pagePy}
      {...props}
    >
      {children}
    </Container>
  );
}

interface SectionHeadingProps {
  title: React.ReactNode;
  /** Muted second half of the heading, rendered inline after the title. */
  subtitle?: React.ReactNode;
  /** "section" for in-page sections, "statement" for the larger lead-in. */
  size?: "section" | "statement";
  /** Vertical padding — defaults to none so the parent controls the rhythm. */
  py?: SectionHeadingSpacing;
}

type SectionHeadingSpacing = React.ComponentProps<typeof Group>["py"];

/**
 * Section heading: title plus a dimmed continuation, matching the home
 * "Popular picks from us. / Bestsellers that everyone loves." pattern.
 *
 * The two halves sit inline on desktop and wrap onto their own lines on
 * phones, where there is no room for both beside each other.
 *
 * The reveal is built in, so every heading on the site rises into place the
 * same way without each page having to opt in.
 */
export function SectionHeading({
  title,
  subtitle,
  size = "section",
  py,
}: SectionHeadingProps) {
  const fontSize = size === "statement" ? TYPE.statement : TYPE.sectionTitle;

  return (
    <Reveal>
      <Group gap="xs" py={py} wrap="wrap">
        <Text fz={fontSize} lh={1.2}>
          {title}
        </Text>
        {subtitle && (
          <Text fz={fontSize} lh={1.2} opacity={TYPE.mutedOpacity}>
            {subtitle}
          </Text>
        )}
      </Group>
    </Reveal>
  );
}
