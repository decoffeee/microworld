/**
 * The public content layer: the home hero and the featured collections. Data
 * only — the screens that render it live in `home` and `featured`.
 */

export * from "./content.types";

export {
  fetchHeroSlides,
  fetchCollections,
  fetchCollection,
} from "./content.api";

export { useHeroSlides, useCollections, useCollection } from "./content.hooks";

export { contentKeys } from "./content.keys";

export { toFeaturedCollection } from "./content.adapters";
