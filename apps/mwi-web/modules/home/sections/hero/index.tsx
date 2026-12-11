"use client";

import { useMemo, useRef, useState } from "react";
import Link from "next/link";

import {
  AnimatePresence,
  motion,
  useInView,
  useReducedMotion,
  type PanInfo,
} from "framer-motion";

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

import { useHeroRotation } from "./hero.hooks";
import styles from "./hero.module.css";
import { HeroRail } from "./HeroRail";
import {
  GRID,
  HERO,
  INTRO,
  LAYOUT,
  MOTION,
  SALE,
  TYPE,
} from "@/config/theme/tokens";
import { parseDecimal } from "@/lib/money";
import { productHref } from "@/modules/catalogue";
import { useHeroSlides, type HeroSlidePublic } from "@/modules/content";
import { discountPercent } from "@/utils/pricing";

/** Hold the hero back until the intro overlay has finished fading out. */
const AFTER_INTRO = INTRO.exitAt + INTRO.exitDuration * 0.5;

/** What the hero shows: one product and the film behind it. */
interface HeroFeature {
  /** Stable key for the slide: the copy swaps when it changes. */
  id: string;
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
  id: "built-in",
  name: "ASUS Zenbook A14 (UX3407)",
  description:
    'ASUS Zenbook A14 UX3407RA (Intel Core Ultra 7 Processor 256V | 32GB LPDDR5X RAM | 1TB SSD | Intel Arc 140V Graphics | 14" 3K (2880 x 1800) 120Hz 100% DCI-P3 OLED Display | Ceraluminum™ under 1kg | up to 32hr battery | Windows 11 Home)',
  price: 164999,
  originalPrice: 189999,
  href: "/product/asus-zenbook-a14-ux3407",
  videoId: HERO.videoId,
};

/**
 * One live slide as a feature, or null when its product has no price.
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
    id: slide.id,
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

/** Every live slide that can be shown, or the built-in feature when none can. */
function featuresFromSlides(slides: HeroSlidePublic[] | undefined) {
  const live = (slides ?? [])
    .map(featureFromSlide)
    .filter((feature): feature is HeroFeature => feature !== null);
  return live.length > 0 ? live : [FEATURE];
}

interface HeroColumnProps {
  children: React.ReactNode;
  /** Position in the row; each step arrives a beat after the one before. */
  index: number;
  /** Seconds to wait first: the intro on page entry, nothing on a swap. */
  delay: number;
  reducedMotion: boolean;
}

/**
 * One column of the hero copy. It rises in like every other reveal on the
 * page, and lifts away when the hero moves on to the next slide.
 */
function HeroColumn({
  children,
  index,
  delay,
  reducedMotion,
}: HeroColumnProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: reducedMotion ? 0 : MOTION.rise }}
      animate={{
        opacity: 1,
        y: 0,
        transition: {
          duration: MOTION.duration,
          delay: delay + index * MOTION.stagger,
          ease: MOTION.ease,
        },
      }}
      exit={{
        opacity: 0,
        y: reducedMotion ? 0 : -MOTION.rise / 2,
        transition: { duration: MOTION.duration / 2, ease: MOTION.ease },
      }}
    >
      {children}
    </motion.div>
  );
}

/**
 * The film behind the copy. A new film mounts on top of the old one and fades
 * in once it has had a moment to start playing; the old one is only dropped
 * after it is fully covered, so the frame never cuts to black.
 */
function HeroFilm({ videoId }: { videoId: string }) {
  return (
    <AnimatePresence initial={false}>
      <motion.div
        key={videoId}
        style={{ position: "absolute", inset: 0 }}
        initial={{ opacity: 0 }}
        animate={{
          opacity: 1,
          transition: { duration: HERO.filmFade, delay: HERO.filmBootDelay },
        }}
        exit={{
          opacity: 0,
          transition: {
            duration: HERO.filmFade / 2,
            delay: HERO.filmBootDelay + HERO.filmFade,
          },
        }}
      >
        {/* 16:9 held to cover: whichever of the two sizings is larger wins, so
            the film fills the section on both tall phones and wide desktops. */}
        <iframe
          src={videoSrc(videoId)}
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
      </motion.div>
    </AnimatePresence>
  );
}

interface HeroCopyProps {
  feature: HeroFeature;
  delay: number;
  reducedMotion: boolean;
}

/** Name, description and price of the slide on show. */
function HeroCopy({ feature, delay, reducedMotion }: HeroCopyProps) {
  const discount = discountPercent(feature.price, feature.originalPrice);
  const column = { delay, reducedMotion };

  return (
    <SimpleGrid
      cols={{ base: 1, lg: 3 }}
      spacing={{ base: "md", lg: GRID.spacing }}
    >
      <HeroColumn index={0} {...column}>
        <Text
          c="white"
          fz={{ base: "1.75rem", sm: "2.25rem", lg: "3rem" }}
          lh={1.1}
        >
          {feature.name}
        </Text>
      </HeroColumn>

      <HeroColumn index={1} {...column}>
        <Text c="white" size="xs" opacity={0.85}>
          {feature.description}
        </Text>
      </HeroColumn>

      <HeroColumn index={2} {...column}>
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
      </HeroColumn>
    </SimpleGrid>
  );
}

export function HomeHero() {
  const sectionRef = useRef<HTMLElement>(null);
  const { data: slides, isPending } = useHeroSlides();
  const reducedMotion = useReducedMotion() ?? false;
  const inView = useInView(sectionRef, { amount: 0.3 });
  const [userPaused, setUserPaused] = useState(false);
  /** The pointer or keyboard focus is on the copy: hold the slide for them. */
  const [engaged, setEngaged] = useState(false);

  const features = useMemo(() => featuresFromSlides(slides), [slides]);
  const rotation = useHeroRotation(features.length);

  /**
   * Nothing until the slides have answered, so the film loads once with the
   * right video instead of swapping. The intro overlay covers this moment.
   */
  const feature = isPending ? null : features[rotation.active];
  const isCarousel = !isPending && features.length > 1;
  const playing = !userPaused && !engaged && inView && !reducedMotion;

  const handlePanEnd = (_: PointerEvent, info: PanInfo) => {
    const { x, y } = info.offset;
    if (Math.abs(x) < HERO.swipeDistance || Math.abs(x) < Math.abs(y)) return;
    if (x < 0) rotation.next();
    else rotation.previous();
  };

  return (
    <section
      ref={sectionRef}
      id={HERO.sectionId}
      aria-roledescription={isCarousel ? "carousel" : undefined}
      aria-label={isCarousel ? "Featured products" : undefined}
      style={{
        position: "relative",
        overflow: "hidden",
        background: "var(--mantine-color-black)",
      }}
    >
      <Box
        aria-hidden
        pos="absolute"
        inset={0}
        style={{ pointerEvents: "none" }}
      >
        {feature && <HeroFilm videoId={feature.videoId} />}
      </Box>

      {/* A light shade at the foot of the frame, where the copy sits, and a
          trace at the top for the navigation. The middle is left clear. */}
      <Box
        aria-hidden
        pos="absolute"
        inset={0}
        style={{
          pointerEvents: "none",
          background:
            "linear-gradient(to top, rgba(0,0,0,0.6) 0%, rgba(0,0,0,0.12) 40%, rgba(0,0,0,0) 65%, rgba(0,0,0,0.2) 100%)",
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
          <motion.div
            className={styles.stage}
            onPanEnd={isCarousel ? handlePanEnd : undefined}
            onPointerEnter={() => setEngaged(true)}
            onPointerLeave={() => setEngaged(false)}
            onFocus={() => setEngaged(true)}
            onBlur={() => setEngaged(false)}
          >
            {/* Announce a slide only when the visitor chose it, not on every
                automatic change. */}
            <div aria-live={playing ? "off" : "polite"}>
              <AnimatePresence mode="wait">
                <HeroCopy
                  key={feature.id}
                  feature={feature}
                  delay={rotation.hasRotated ? 0 : AFTER_INTRO}
                  reducedMotion={reducedMotion}
                />
              </AnimatePresence>
            </div>

            {isCarousel && (
              <HeroRail
                items={features}
                active={rotation.active}
                playing={playing}
                userPaused={userPaused}
                showToggle={!reducedMotion}
                onSelect={rotation.goTo}
                onNext={rotation.next}
                onPrevious={rotation.previous}
                onToggle={() => setUserPaused((paused) => !paused)}
              />
            )}
          </motion.div>
        )}
      </Container>
    </section>
  );
}
