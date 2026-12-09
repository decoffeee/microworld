"use client";

import {
  Box,
  Button,
  Container,
  Group,
  SimpleGrid,
  Stack,
  Text,
} from "@peppermint/ui";
import { ArrowUpRightIcon } from "@peppermint/ui/icons";

import Link from "next/link";
import { Reveal } from "@/components/Reveal";
import styles from "./hero.module.css";
import { GRID, HERO, INTRO, LAYOUT, SALE, TYPE } from "@/config/theme/tokens";
import { parseDecimal } from "@/lib/money";
import { productHref } from "@/modules/catalogue";
import { useHeroSlides, type HeroSlidePublic } from "@/modules/content";
import { discountPercent } from "@/utils/pricing";

/** Hold the hero back until the intro overlay has finished fading out. */
const AFTER_INTRO = INTRO.exitAt + INTRO.exitDuration * 0.5;

/** What the hero shows: one product and the film behind it. */
interface HeroFeature {
  name: string;
  description: string;
  price: number;
  /** The struck-through amount, or null when there is none. */
  originalPrice: number | null;
  href: string;
  videoId: string;
}

/**
 * The built-in feature, shown when no hero slide is published (D6) or the read
 * fails, so the page never renders an empty hero.
 */
const FEATURE: HeroFeature = {
  name: "ASUS Zenbook A14 (UX3407)",
  description:
    'ASUS Zenbook A14 UX3407RA (Intel Core Ultra 7 Processor 256V | 32GB LPDDR5X RAM | 1TB SSD | Intel Arc 140V Graphics | 14" 3K (2880 x 1800) 120Hz 100% DCI-P3 OLED Display | Ceraluminum™ under 1kg | up to 32hr battery | Windows 11 Home)',
  price: 164999,
  originalPrice: 189999,
  href: "/product/asus-zenbook-a14-ux3407",
  videoId: HERO.videoId,
};

/**
 * The first live slide as a feature, or null when its product has no price.
 *
 * The price shown is the one the shopper pays: the live deal's, else the card's.
 * The strike-through is the regular price under a deal; otherwise the slide's
 * `display_price` when it is higher than that (it is display only, never
 * charged), else the card's own compare-at price.
 */
function featureFromSlide(slide: HeroSlidePublic): HeroFeature | null {
  const { product } = slide;
  const regular = parseDecimal(product.price);
  if (regular === null) return null;

  const dealPrice = parseDecimal(product.deal?.price);
  const displayPrice = parseDecimal(slide.display_price);
  const price = dealPrice ?? regular;

  let originalPrice = parseDecimal(product.compare_at_price);
  if (dealPrice !== null) originalPrice = regular;
  else if (displayPrice !== null && displayPrice > price) {
    originalPrice = displayPrice;
  }

  return {
    name: product.name,
    description: product.short_description,
    price,
    originalPrice,
    href: productHref(product),
    videoId: slide.youtube_video_id ?? HERO.videoId,
  };
}

/** Nepali grouping — 1,64,999 rather than 164,999. */
const asRupees = (amount: number) => `NRs. ${amount.toLocaleString("en-IN")}`;

/**
 * `playlist` pointing back at the same id is what makes `loop` work on a
 * single video; `mute` is what lets `autoplay` run at all in every browser.
 *
 * Everything else strips the player back to bare film: no controls, captions,
 * annotations, related videos or keyboard handling. `cc_load_policy=0` is the
 * one that matters for viewers whose YouTube account turns subtitles on by
 * default — without it their captions burn into the hero.
 */
function videoSrc(videoId: string) {
  return (
    `https://www.youtube.com/embed/${videoId}` +
    `?autoplay=1&mute=1&loop=1&playlist=${videoId}` +
    "&controls=0&modestbranding=1&rel=0&playsinline=1&disablekb=1&fs=0" +
    "&iv_load_policy=3&cc_load_policy=0"
  );
}

export function HomeHero() {
  const { data: slides, isPending } = useHeroSlides();

  /**
   * Nothing until the slides have answered, so the film loads once with the
   * right video instead of swapping. The intro overlay covers this moment.
   */
  const liveFeature = slides?.[0] ? featureFromSlide(slides[0]) : null;
  const feature = isPending ? null : (liveFeature ?? FEATURE);
  const discount = feature
    ? discountPercent(feature.price, feature.originalPrice)
    : null;

  return (
    <section
      id={HERO.sectionId}
      style={{
        position: "relative",
        overflow: "hidden",
        background: "var(--mantine-color-black)",
      }}
    >
      {/* 16:9 held to cover: whichever of the two sizings is larger wins, so
          the film fills the section on both tall phones and wide desktops. */}
      <Box
        aria-hidden
        pos="absolute"
        inset={0}
        style={{ pointerEvents: "none" }}
      >
        {feature && (
          <iframe
            src={videoSrc(feature.videoId)}
            title="microworld"
            allow="autoplay; encrypted-media"
            tabIndex={-1}
            style={{
              position: "absolute",
              top: "50%",
              left: "50%",
              transform: `translate(-50%, -50%) scale(${HERO.videoScale})`,
              width: "100vw",
              height: "56.25vw",
              minWidth: "177.78vh",
              minHeight: "100%",
              border: 0,
              filter: `brightness(${HERO.videoBrightness})`,
            }}
          />
        )}
      </Box>

      {/* Extra shade at the foot of the frame, where the copy sits. */}
      <Box
        aria-hidden
        pos="absolute"
        inset={0}
        style={{
          pointerEvents: "none",
          background:
            "linear-gradient(to top, rgba(0,0,0,0.75) 0%, rgba(0,0,0,0.25) 45%, rgba(0,0,0,0.35) 100%)",
        }}
      />

      <Container
        pos="relative"
        pt={{
          base: 40 + LAYOUT.navHeight,
          sm: 60 + LAYOUT.navHeight,
          lg: 80 + LAYOUT.navHeight,
        }}
        pb={{ base: 40, sm: 60, lg: 80 }}
        /**
         * `svh` keeps the hero from being clipped by mobile browser chrome;
         * `mih` (not `h`) lets it grow when the copy wraps onto more lines.
         */
        mih={{ base: "100svh", lg: "100vh" }}
        style={{
          display: "flex",
          flexDirection: "column",
          justifyContent: "flex-end",
        }}
      >
        {feature && (
          <SimpleGrid
            cols={{ base: 1, lg: 3 }}
            spacing={{ base: "md", lg: GRID.spacing }}
          >
            <Reveal delay={AFTER_INTRO}>
              <Text
                c="white"
                fz={{ base: "1.75rem", sm: "2.25rem", lg: "3rem" }}
                lh={1.1}
              >
                {feature.name}
              </Text>
            </Reveal>

            <Reveal delay={AFTER_INTRO} index={1}>
              <Text c="white" size="xs" opacity={0.85}>
                {feature.description}
              </Text>
            </Reveal>

            <Reveal delay={AFTER_INTRO} index={2}>
              <Stack gap="xs" className={styles.priceBlock}>
                <Text c="white" fz={TYPE.statement} lh={1.1}>
                  {asRupees(feature.price)}
                </Text>

                <Group gap="xs" wrap="wrap">
                  {feature.originalPrice !== null && (
                    <Text c="white" size="sm" opacity={0.6} td="line-through">
                      {asRupees(feature.originalPrice)}
                    </Text>
                  )}
                  {discount !== null && (
                    <Text size="sm" fw={600} c={SALE.color}>
                      {discount}% off
                    </Text>
                  )}
                </Group>

                <Button
                  component={Link}
                  href={feature.href}
                  variant="white"
                  c="black"
                  rightSection={<ArrowUpRightIcon weight="bold" />}
                >
                  View Product
                </Button>
              </Stack>
            </Reveal>
          </SimpleGrid>
        )}
      </Container>
    </section>
  );
}
