export interface FeaturedCollection {
  /** URL segment: /featured/[slug] */
  slug: string;
  /** Small kicker shown above the title, both on the home card and the page */
  label: string;
  /** Headline used on the home card */
  cardTitle: string;
  /** Headline used as the page heading */
  title: string;
  /** Muted line shown beside the page heading */
  tagline: string;
  /** Longer copy shown under the page heading */
  description: string;
  /** Wide banner shown at the top of the collection page */
  headerImage: string;
  /** Portrait image used by the home card */
  cardImage?: string;
  /** Background image used by the home card when it has no portrait image */
  cardBgImage?: string;
  textColor?: string;
  actionColor?: string;
  /** Ids of the products that belong to this collection */
  productIds: string[];
}

/**
 * The built-in collections: the home cards when no collection is published, and
 * the pages those cards open. Live collections come from the content API
 * (`modules/content`) and replace them.
 */
export const FEATURED_COLLECTIONS: FeaturedCollection[] = [
  {
    slug: "deals-of-the-month",
    label: "Deals of the Month",
    cardTitle: "Here are some laptops you would want for your 2026.",
    title: "deals of the month",
    tagline: "picked for 2026.",
    description:
      "The laptops our team keeps recommending this month — flagship performance, current-gen silicon, and prices that are actually worth the upgrade.",
    headerImage:
      "https://store.storeimages.cdn-apple.com/1/as-images.apple.com/is/store-card-40-apple-music-202509?wid=800&hei=1000&fmt=p-jpg&qlt=95&.v=REFqMnc0RUtNcWNBem5LRlFGZ25lZDA2cHF6SXV4ckNWYnFUOUZLbDdhdHFTRjNxbmh1UnU2R29ibGdpZUFXc0prY3crUWRsN1dqVjRnMHR5S1hVblA5cThJWHhkRERtVkYrVllZWnRyZEtNaXNLODV0dGVXcTFKcm95Yld5UnM",
    cardImage:
      "https://store.storeimages.cdn-apple.com/1/as-images.apple.com/is/store-card-40-apple-music-202509?wid=800&hei=1000&fmt=p-jpg&qlt=95&.v=REFqMnc0RUtNcWNBem5LRlFGZ25lZDA2cHF6SXV4ckNWYnFUOUZLbDdhdHFTRjNxbmh1UnU2R29ibGdpZUFXc0prY3crUWRsN1dqVjRnMHR5S1hVblA5cThJWHhkRERtVkYrVllZWnRyZEtNaXNLODV0dGVXcTFKcm95Yld5UnM",
    textColor: "dark",
    actionColor: "dark",
    productIds: ["1", "2", "3", "5", "8", "11"],
  },
  {
    slug: "sound-picks",
    label: "Deals of the Month",
    cardTitle: "Best airpods for you to get today.",
    title: "sound picks",
    tagline: "hear the difference.",
    description:
      "Earbuds and headphones worth your ears — noise cancellation that actually works, all-day battery, and fits that stay put.",
    headerImage:
      "https://www.apple.com/v/accessibility/ab/images/overview/feature_hearing_aid__bvfo12ww2mfm_large.jpg",
    cardBgImage:
      "url(https://www.apple.com/v/accessibility/ab/images/overview/feature_hearing_aid__bvfo12ww2mfm_large.jpg)",
    textColor: "gray.0",
    actionColor: "white",
    productIds: ["2", "4", "6", "9"],
  },
  {
    slug: "bundle-deals",
    label: "Bundle Deals",
    cardTitle: "Powerful alone,\nSuperpowered together.",
    title: "bundle deals",
    tagline: "better together.",
    description:
      "Buy the pair, keep the savings. Machines and accessories that were built to work with each other, bundled at a price neither hits alone.",
    headerImage:
      "https://store.storeimages.cdn-apple.com/1/as-images.apple.com/is/store-card-50-continuity-202510_GEO_US?wid=960&hei=1000&fmt=p-jpg&qlt=95&.v=MkxpRXJEbEM4SjVucjFvcTdEU1BlKytEMU8wSFV2cUJ5OUt4eTB3dVNtSEFkWTlnaEhRWXFUU1Nhem4xR20wcHN2Mmx4a3VvSnUzaFUvSVlVRUJkbEJDTmlWU3RJRnkvdVFKL2dPMHRvaU1UTm9KMUZUZjFaM2tCUGFwdktmdHI",
    cardImage:
      "https://store.storeimages.cdn-apple.com/1/as-images.apple.com/is/store-card-50-continuity-202510_GEO_US?wid=960&hei=1000&fmt=p-jpg&qlt=95&.v=MkxpRXJEbEM4SjVucjFvcTdEU1BlKytEMU8wSFV2cUJ5OUt4eTB3dVNtSEFkWTlnaEhRWXFUU1Nhem4xR20wcHN2Mmx4a3VvSnUzaFUvSVlVRUJkbEJDTmlWU3RJRnkvdVFKL2dPMHRvaU1UTm9KMUZUZjFaM2tCUGFwdktmdHI",
    textColor: "dark",
    actionColor: "dark",
    productIds: ["3", "7", "10", "12"],
  },
  {
    slug: "holiday-gifting",
    label: "Deals of the Month",
    cardTitle: "Here are some laptops you would want for your 2026.",
    title: "holiday gifting",
    tagline: "wrapped and ready.",
    description:
      "Gifts that survive the unboxing hype — everyday machines, easy accessories, and a few splurges for the person who has everything.",
    headerImage:
      "https://store.storeimages.cdn-apple.com/1/as-images.apple.com/is/store-card-40-holiday-gifting-202512?wid=800&hei=1000&fmt=p-jpg&qlt=95&.v=VXNuZmVZU0R3VzJZalF2dFJTeUN3N0FnNjZ5b3VuRHdiZ0w2a3JLMHRPMytjMHlOSllWaUF4RHRmU1JETWwvWnFmS3YvQ0doSFZENndQR0J4TTRqbjV0VnRTbFBkWnJlc1BPQlB5bDBMSENGREFZSmxrYThHNjlsalVwb3Bsd2o",
    cardImage:
      "https://store.storeimages.cdn-apple.com/1/as-images.apple.com/is/store-card-40-holiday-gifting-202512?wid=800&hei=1000&fmt=p-jpg&qlt=95&.v=VXNuZmVZU0R3VzJZalF2dFJTeUN3N0FnNjZ5b3VuRHdiZ0w2a3JLMHRPMytjMHlOSllWaUF4RHRmU1JETWwvWnFmS3YvQ0doSFZENndQR0J4TTRqbjV0VnRTbFBkWnJlc1BPQlB5bDBMSENGREFZSmxrYThHNjlsalVwb3Bsd2o",
    textColor: "dark",
    actionColor: "dark",
    productIds: ["1", "4", "6", "8", "9", "12"],
  },
];

export function getFeaturedCollection(slug: string) {
  return FEATURED_COLLECTIONS.find((c) => c.slug === slug);
}

/** `/featured/[slug]` */
export interface ModuleFeaturedProps {
  params: Promise<{ slug: string }>;
}
