/**
 * Design tokens for mwi-web2.
 *
 * These values are extracted from the home module, which is the reference
 * design system for the app. Every other page (explore, featured, product)
 * must consume these tokens instead of hardcoding spacing so the vertical
 * rhythm and grid gutters stay identical across the site.
 *
 * Values written as `{ base, sm, lg }` are Mantine responsive style-prop
 * objects: `base` is the phone value, `lg` restores the original desktop
 * design. They only work on style props (`py`, `my`, `fz`, `h`, …) and on
 * `SimpleGrid cols` — a Mantine `size` prop is not responsive, use `fz`.
 */

// * VERTICAL RHYTHM
export const SPACING = {
  /** Space above/below a full page section (home featured, popular, category). */
  sectionPy: { base: 24, sm: 36, lg: 48 },
  /** Space above/below a listing page shell (explore, featured collection). */
  pagePy: { base: 32, sm: 48, lg: 64 },
  /** Space between a section heading and the content block under it.
   *  Scalar: also consumed as `Stack gap`, which is not a responsive prop. */
  blockMy: "xl",
  /** Padding around a page-level header row. */
  headerPy: { base: "sm", lg: "lg" },
  /** Height of a full-bleed collection banner. */
  bannerH: { base: 220, sm: 280, lg: 360 },
  /** Padding around a heading that sits directly under a full-bleed banner —
   *  roomier than `headerPy` so the title is not crowded by the artwork. */
  bannerHeadingPy: { base: "lg", sm: "xl", lg: 48 },
  /** Gap between stacked blocks inside a section.
   *  Scalar: consumed as `Stack gap`, which is not a responsive prop. */
  stackGap: "xl",
} as const;

// * GRIDS
export const GRID = {
  /** Card grid spacing — matches the SimpleGrid default in the Mantine theme. */
  spacing: 4,
  /** Grid `gap` between a sidebar column and its content column (Mantine 9 renamed `gutter` to `gap`). */
  colGap: "md",
  /** Product card columns on listing pages. */
  productCols: { base: 2, md: 3, lg: 4 },
  /** Product card columns inside a home section rail. */
  railCols: { base: 2, sm: 3, md: 4, lg: 5 },
  /** How many skeleton cards to render while a rail loads (widest rail). */
  railSkeletonCount: 5,
  /** Editorial cards (home featured collections). */
  featuredCols: { base: 1, sm: 2, lg: 4 },
} as const;

// * TYPE SCALE
export const TYPE = {
  /** Page title (explore / featured collection headings). */
  pageTitle: { base: "1.75rem", sm: "2.25rem", lg: "3rem" },
  /** Marketing statement at the top of a section. */
  statement: { base: "1.25rem", sm: "1.5rem", lg: "2rem" },
  /** Standard section title. */
  sectionTitle: { base: "1.15rem", sm: "1.35rem", lg: "1.75rem" },
  /** Opacity applied to the secondary half of a heading. */
  mutedOpacity: 0.5,
} as const;

// * PANELS
export const PANEL = {
  /** Sticky filter panel height — viewport minus nav + toolbar. */
  height: "calc(100vh - 130px)",
  /** Gap between filter panel blocks. */
  gap: "md",
  /** Height of the toolbar row. */
  toolbarHeight: 40,
} as const;

// * MEDIA
export const MEDIA = {
  /** Product image height inside a card. */
  cardImageH: { base: 150, sm: 200, lg: 250 },
  /** Editorial image height inside a home featured card. */
  featuredImageH: { base: 240, sm: 300, lg: 400 },
  /** Minimum height of a "microworld difference" card — tall enough that the
   *  icon and the copy sit at opposite ends of the card. */
  differenceCardH: { base: 200, sm: 260, lg: 340 },
} as const;

// * LAYOUT
export const LAYOUT = {
  /** Height of the fixed navigation bar. Pages that do not open with a
   *  full-bleed hero reserve this much room so their first row clears it. */
  navHeight: 40,
  /** Stacking order of the fixed chrome. The intro overlay sits above this. */
  navZIndex: 100,
} as const;

// * HERO
export const HERO = {
  /** YouTube id of the looping background film. */
  videoId: "OI7iwNpZU94",
  /** DOM id of the hero section. The nav watches this element to decide
   *  whether it is currently sitting over the film. */
  sectionId: "home-hero",
  /** How far the film is dimmed so white copy stays legible on top of it.
   *  Kept light: the foot-of-frame shade does most of the legibility work. */
  videoBrightness: 0.72,
  /** Seconds a slide holds before the hero moves to the next one. */
  slideSeconds: 9,
  /** Seconds a new film is given to start playing before it fades in. */
  filmBootDelay: 0.5,
  /** Seconds the incoming film takes to fade in over the outgoing one. */
  filmFade: 1.2,
  /** Horizontal drag, in pixels, that counts as a swipe to the next slide. */
  swipeDistance: 60,
  /** Slight overscale, so any player chrome YouTube still paints at the
   *  edges of the frame is cropped out of view. */
  videoScale: 1.08,
} as const;

// * MOTION
/** Cubic-bezier control points, as framer-motion expects them. */
type Bezier = [number, number, number, number];

/**
 * Shared entry/scroll animation values. Every element that animates in on the
 * site rises `rise` pixels while fading, so the whole page reads as one
 * movement instead of a set of unrelated effects.
 *
 * Not `as const`: `ease` has to stay a mutable 4-tuple for framer-motion.
 */
export const MOTION = {
  /** How far below its resting position an element starts. */
  rise: 24,
  /** Reveal duration in seconds. */
  duration: 0.6,
  /** Delay added per sibling in a staggered group (cards in a grid). */
  stagger: 0.06,
  /** Ease-out curve shared by the reveal and the intro. */
  ease: [0.22, 1, 0.36, 1] as Bezier,
  /**
   * Shrinks the viewport used to detect "in view" so an element starts
   * animating a little before it reaches the bottom edge of the screen.
   */
  viewportMargin: "0px 0px -8% 0px",
};

// * INTRO
/** Timeline (seconds) for the full-page black intro on the home page. */
export const INTRO = {
  /** "microworld" fades up immediately. */
  brandDuration: 0.55,
  /** "| your tech arsenal" follows a beat later. */
  tagDelay: 0.45,
  tagDuration: 0.55,
  /** When the whole overlay starts fading out. */
  exitAt: 1.7,
  exitDuration: 0.7,
};

// * BANNER
/**
 * Backgrounds for the full-bleed collection banner (`/featured/[slug]`). Each
 * collection is given one of these by its slug, so a page keeps the same
 * gradient between visits. Every stop is a shade 7–9 so the banner's white
 * copy stays at WCAG AA contrast.
 */
export const BANNER = {
  gradients: [
    "linear-gradient(135deg, var(--mantine-color-indigo-9) 0%, var(--mantine-color-violet-7) 100%)",
    "linear-gradient(135deg, var(--mantine-color-dark-8) 0%, var(--mantine-color-blue-8) 100%)",
    "linear-gradient(135deg, var(--mantine-color-grape-9) 0%, var(--mantine-color-pink-8) 100%)",
    "linear-gradient(135deg, var(--mantine-color-teal-9) 0%, var(--mantine-color-cyan-8) 100%)",
    "linear-gradient(135deg, var(--mantine-color-red-9) 0%, var(--mantine-color-orange-8) 100%)",
  ],
} as const;

// * SALE
/**
 * Everything that signals a discount is red, so a shopper can spot a deal
 * without reading it: the "Sale" flag on a card, the discounted price, the
 * "% OFF" pill and the countdown all pull from here.
 */
export const SALE = {
  /** Mantine colour key for filled surfaces (badges, pills). */
  color: "red.6",
  /** Slightly darker shade for red text on a light background. */
  textColor: "red.7",
  /** Below this many percent a discount is not worth shouting about. */
  minPercentToShow: 1,
} as const;
