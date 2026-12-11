import type { HomeSectionFormValues } from "./home-browse.types";

/** The most sections the home page holds. Past it, create is `CONTENT_HOME_SECTIONS_FULL`. */
export const HOME_SECTIONS_CAP = 12;

/** Relative to the API's `/api/v1` base. */
export const HOME_SECTIONS_PATH = "/content/admin/home-sections/";

/** The storefront's own read — used only to learn which sections it shows. */
export const PUBLIC_HOME_SECTIONS_PATH = "/content/public/home-sections/";

export const HEADING_MAX = 80;

/** The reason "Pin category" is disabled at the cap. */
export const CAP_REASON = `The home page holds ${HOME_SECTIONS_CAP} Browse sections. Unpin one to add another.`;

/** Why a published section is not on the storefront, by cause. */
export const NOT_SHOWN_INACTIVE = "The category or its department is inactive.";
export const NOT_SHOWN_EMPTY =
  "The category has no product the storefront lists.";

export const CATEGORY_HELPER = "Products from its subcategories show too.";
export const HEADING_HELPER =
  "Shown on the home tab. Leave empty to use the category name.";

/** A new section: no category yet, no label, a draft. */
export const EMPTY_HOME_SECTION_FORM: HomeSectionFormValues = {
  category: "",
  heading: "",
  is_published: false,
};

/** Shown when a save fails and the server gave no better sentence. */
export const SAVE_FALLBACK = "That could not be saved.";
