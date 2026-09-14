/**
 * Query keys for the customer surface.
 *
 * Array form, never a stringly-typed `"profile"`, so an invalidation can target a
 * whole subtree (`["customer"]` drops profile, addresses, wishlist and reviews in
 * one call — which is exactly what signing out needs to do).
 */
export const customerKeys = {
  all: ["customer"] as const,
  profile: () => [...customerKeys.all, "profile"] as const,
  addresses: () => [...customerKeys.all, "addresses"] as const,
  wishlist: () => [...customerKeys.all, "wishlist"] as const,
  reviews: () => [...customerKeys.all, "reviews"] as const,
  recentlyViewed: () => [...customerKeys.all, "recently-viewed"] as const,
};
