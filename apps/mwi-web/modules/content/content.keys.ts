/** Content query keys, array form so a prefix invalidates a subtree. */
export const contentKeys = {
  all: ["content"] as const,

  hero: () => [...contentKeys.all, "hero"] as const,

  collections: () => [...contentKeys.all, "collections"] as const,
  collection: (slug: string) =>
    [...contentKeys.collections(), "detail", slug] as const,
};
