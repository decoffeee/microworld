/**
 * `/sitemap.xml` — every page a crawler should find: the fixed pages, every
 * published product, live collections and published blog posts.
 *
 * Rendered per request (`connection()`), never at build, so it lists what is
 * live now. Each read goes through the server's 60-second cached `fetch`
 * (`lib/api.ts`), so a crawler hitting it repeatedly costs one pass a minute.
 * A failed read drops only its own section — a partial sitemap beats a 500.
 */

import type { MetadataRoute } from "next";
import { connection } from "next/server";

import { absoluteUrl } from "@/config/site";
import { productHref } from "@/modules/catalogue/catalogue.adapters";
import { fetchProducts } from "@/modules/catalogue/catalogue.api";
import {
  fetchBlogPosts,
  fetchCollections,
} from "@/modules/content/content.api";

/** The listing's maximum page size (`core` §3: larger is clamped). */
const PRODUCT_PAGE_SIZE = 100;
/** Safety bounds on the paging loops: 5,000 products, 240 posts. */
const MAX_PRODUCT_PAGES = 50;
const MAX_BLOG_PAGES = 20;

type Entry = MetadataRoute.Sitemap[number];

async function productEntries(): Promise<Entry[]> {
  const entries: Entry[] = [];
  for (let page = 1; page <= MAX_PRODUCT_PAGES; page += 1) {
    const { rows, meta } = await fetchProducts({
      page,
      page_size: PRODUCT_PAGE_SIZE,
    });
    for (const product of rows) {
      entries.push({
        url: absoluteUrl(productHref(product)),
        changeFrequency: "daily",
        priority: 0.8,
      });
    }
    if (!meta.next) break;
  }
  return entries;
}

async function collectionEntries(): Promise<Entry[]> {
  const collections = await fetchCollections();
  return collections.map((collection) => ({
    url: absoluteUrl(`/featured/${collection.slug}`),
    changeFrequency: "weekly",
    priority: 0.6,
  }));
}

async function blogEntries(): Promise<Entry[]> {
  const entries: Entry[] = [];
  for (let page = 1; page <= MAX_BLOG_PAGES; page += 1) {
    const { rows, meta } = await fetchBlogPosts(page);
    for (const post of rows) {
      entries.push({
        url: absoluteUrl(`/blog/${post.slug}`),
        lastModified: post.published_at,
        changeFrequency: "monthly",
        priority: 0.5,
      });
    }
    if (!meta.next) break;
  }
  return entries;
}

const FIXED_PAGES: Entry[] = [
  { url: absoluteUrl("/"), changeFrequency: "daily", priority: 1 },
  { url: absoluteUrl("/explore"), changeFrequency: "daily", priority: 0.9 },
  { url: absoluteUrl("/blog"), changeFrequency: "weekly", priority: 0.5 },
  { url: absoluteUrl("/faq"), changeFrequency: "monthly", priority: 0.4 },
];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  await connection();

  const sections = await Promise.allSettled([
    productEntries(),
    collectionEntries(),
    blogEntries(),
  ]);

  return [
    ...FIXED_PAGES,
    ...sections.flatMap((section) =>
      section.status === "fulfilled" ? section.value : [],
    ),
  ];
}
