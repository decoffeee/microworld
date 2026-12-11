/** Content query keys, array form so a prefix invalidates a subtree. */
export const contentKeys = {
  all: ["content"] as const,

  hero: () => [...contentKeys.all, "hero"] as const,

  homeSections: () => [...contentKeys.all, "home-sections"] as const,

  collections: () => [...contentKeys.all, "collections"] as const,
  collection: (slug: string) =>
    [...contentKeys.collections(), "detail", slug] as const,

  faq: () => [...contentKeys.all, "faq"] as const,

  blog: () => [...contentKeys.all, "blog"] as const,
  blogList: (page: number) => [...contentKeys.blog(), "list", page] as const,
  blogPost: (slug: string) => [...contentKeys.blog(), "post", slug] as const,
};
