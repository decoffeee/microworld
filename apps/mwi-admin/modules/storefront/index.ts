/**
 * The storefront group — what shoppers see beyond the catalogue: the home
 * hero, the home Browse tabs, collections, FAQ, blog and policy pages
 * (`content` 1.4.0).
 *
 * Routes import each module directly (`@/modules/storefront/<name>`); this
 * barrel exists for cross-module readers (the overview, the command palette).
 */

export * from "./blog";
export * from "./collections";
export * from "./faq";
export * from "./hero";
export * from "./home-browse";
export * from "./policy-pages";
