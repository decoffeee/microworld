/**
 * The public content surface, from `content/INTEGRATION.md` §4: the home hero,
 * the home Browse sections, the featured collections, the FAQ and the blog.
 *
 * Every text field here is **plain text** — render it as text, never as HTML or
 * Markdown. Image URLs are versioned (`?v=`) paths on the API: `mediaUrl()` them
 * and keep the version.
 */

import type { BsDate } from "@/lib/bs";
import type { Decimal } from "@/lib/money";
import type { ProductCard } from "@/modules/catalogue";

/* -------------------------------------------------------------------------- */
/* Hero                                                                       */
/* -------------------------------------------------------------------------- */

/**
 * One live home hero slide, in display order. `product` is the inventory
 * `ProductCard` exactly as the listing returns it, live `deal` included.
 */
export interface HeroSlidePublic {
  id: string;
  youtube_url: string;
  /** The 11-character id; null only when a stored link can no longer be read. */
  youtube_video_id: string | null;
  /** At most 300 characters. */
  quote: string;
  /**
   * **Display only**: never charged, not a deal. Shown beside the card's real
   * price; it may be lower, equal or higher.
   */
  display_price?: Decimal | null;
  product: ProductCard;
}

/* -------------------------------------------------------------------------- */
/* Home Browse sections                                                       */
/* -------------------------------------------------------------------------- */

/**
 * One home Browse row (content 1.4.0), in display order: a category staff
 * pinned, with its top products as the backend ranks them (featured, then
 * 30-day page views, then newest; subcategories included).
 */
export interface HomeSectionPublic {
  id: string;
  /** Never blank: staff's heading, or the category's name. */
  heading: string;
  category: {
    id: string;
    name: string;
    slug: string;
    /** Root-relative, versioned; `mediaUrl()` it. Null without an image. */
    image_url?: string | null;
  };
  /** 1–16 inventory cards, exactly as the listing returns them. */
  products: ProductCard[];
}

/* -------------------------------------------------------------------------- */
/* Collections                                                                */
/* -------------------------------------------------------------------------- */

/**
 * One home featured card. Only live collections with at least one visible
 * product are listed.
 */
export interface CollectionCard {
  slug: string;
  /** Menus and kickers, at most 40. */
  label: string;
  /** The home card's headline, at most 80. */
  card_title: string;
  tagline: string;
  card_image_url?: string | null;
  /** `#RRGGBB`, or `""` for the storefront's own default. */
  text_color: string;
  action_color: string;
  product_count: number;
}

/**
 * A collection page's header. Its products come from the inventory listing with
 * `?collection=<slug>`. `product_count` may be 0 on a live collection whose
 * products are all hidden: show the header and an empty grid.
 */
export interface CollectionPublic extends CollectionCard {
  /** The page heading, at most 150. */
  page_title: string;
  /** At most 2,000, plain text. */
  description: string;
  header_image_url?: string | null;
}

/* -------------------------------------------------------------------------- */
/* FAQ                                                                        */
/* -------------------------------------------------------------------------- */

/**
 * One published FAQ item. `question` and `topic` are plain text; `answer` is
 * CommonMark/GFM Markdown, rendered with raw HTML off. `id` is a stable anchor.
 */
export interface FaqItem {
  id: string;
  question: string;
  answer: string;
  /** `""` means no group. Topics compare as exact text. */
  topic: string;
}

/** FAQ items under one topic, in the order the API listed them. */
export interface FaqGroup {
  /** `""` for the items with no topic, which come last. */
  topic: string;
  items: FaqItem[];
}

/* -------------------------------------------------------------------------- */
/* Blog                                                                       */
/* -------------------------------------------------------------------------- */

/** One entry of the public blog list. Plain text except where noted. */
export interface BlogCard {
  slug: string;
  title: string;
  excerpt: string;
  /** Versioned path, or null with no cover. */
  cover_image_url?: string | null;
  /** A byline, not an account; may be `""`. */
  author_name: string;
  /** ISO 8601 UTC; always set on a published post. */
  published_at: string;
  published_at_bs: BsDate | null;
}

/** A published post. `body` is CommonMark/GFM Markdown, raw HTML off. */
export interface BlogPost extends BlogCard {
  body: string;
  /** `""` when unset: fall back to `title`. */
  seo_title: string;
  /** `""` when unset: fall back to `excerpt`. */
  seo_description: string;
}
