import type { HeroFormValues } from "./hero.types";

/** The most slides the home page holds. Past it, create is `CONTENT_HERO_FULL`. */
export const HERO_CAP = 20;

/** Relative to the API's `/api/v1` base. */
export const HERO_PATH = "/content/admin/hero/";

export const QUOTE_MAX = 300;
export const YOUTUBE_URL_MAX = 200;
export const DISPLAY_PRICE_MAX = 9999999999.99;

/** Why a live slide is not on the storefront. The API names no cause. */
export const NOT_SHOWN_REASON =
  "The product isn't on the storefront: unpublished, or its brand, category or department is inactive.";

/** The reason Add is disabled at the cap. */
export const CAP_REASON = `The home page holds ${HERO_CAP} slides. Delete one to add another.`;

export const YOUTUBE_HELPER =
  "https link: youtube.com/watch?v=…, youtube.com/shorts/…, /embed/… or /live/…, youtu.be/…, or youtube-nocookie.com/embed/….";

export const YOUTUBE_REFUSAL =
  "Use an https YouTube video link — watch, shorts, embed, live, youtu.be or youtube-nocookie.";

export const DISPLAY_PRICE_HELPER =
  "Display only. Never charged. The card's real price stays the truth.";

/** A new slide: unpublished, no price, no window. */
export const EMPTY_HERO_FORM: HeroFormValues = {
  product: "",
  youtube_url: "",
  quote: "",
  display_price: "",
  shows_from: null,
  shows_until: null,
  is_published: false,
};

/** Shown when a list or save fails and the server gave no better sentence. */
export const SAVE_FALLBACK = "That could not be saved.";
