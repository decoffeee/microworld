/**
 * The public content layer: the home hero, the home Browse sections, the
 * featured collections, the FAQ and the blog. Data only — the screens live
 * in `home`, `featured`, `faq` and `blog`.
 */

export * from "./content.types";

export {
  fetchHeroSlides,
  fetchHomeSections,
  fetchCollections,
  fetchCollection,
  fetchFaq,
  fetchBlogPosts,
  fetchBlogPost,
  BLOG_PAGE_SIZE,
} from "./content.api";

export {
  useHeroSlides,
  useHomeSections,
  useCollections,
  useCollection,
  useFaq,
  useBlogPosts,
  useBlogPost,
} from "./content.hooks";

export { groupFaqByTopic } from "./content.utils";

export { contentKeys } from "./content.keys";

export { toFeaturedCollection } from "./content.adapters";
