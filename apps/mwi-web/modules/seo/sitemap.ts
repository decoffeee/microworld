/**
 * `/sitemap.xml` — every page a crawler should find: the fixed pages, published
 * products, live collections and published blog posts.
 *
 * Rendered per request (`connection()`), never at build, so it lists what is
 * live now. Each read goes through the server's 60-second cached `fetch`
 * (`lib/api.ts`), so a crawler hitting it repeatedly costs one pass a minute.
 *
 * Failure rules:
 * - A section that fails part-way keeps the pages it already read, and paging
 *   stops at an overall deadline, so a slow API gives a partial sitemap fast
 *   rather than a crawler timeout.
 * - Collections or blog posts failing outright drop only their own section.
 * - Products failing outright fail the whole sitemap (a 500): a crawler retries
 *   that, where a 200 listing no products reads as the catalogue being gone.
 *
 * Page caps are a request budget, not a catalogue limit: every SSR read shares
 * one IP's `storefront_read` throttle (120/min), so a cold sitemap may spend at
 * most ~70 of it. Past 5,000 products it needs splitting into several sitemaps
 * (`generateSitemaps`) — `pending-integration.md`.
 */

import type { MetadataRoute } from "next";
import { connection } from "next/server";

import { absoluteUrl } from "@/config/site";
import type { Paginated } from "@/lib/envelope";
import { productHref } from "@/modules/catalogue/catalogue.adapters";
import { fetchProducts } from "@/modules/catalogue/catalogue.api";
import {
  fetchBlogPosts,
  fetchCollections,
} from "@/modules/content/content.api";

/** The listing's maximum page size (`core` §3: larger is clamped). */
const PRODUCT_PAGE_SIZE = 100;
/** Request budget per section (see above): 5,000 products, 240 posts. */
const MAX_PRODUCT_PAGES = 50;
const MAX_BLOG_PAGES = 20;
/** No new page is read after this long; what was read is still listed. */
const PAGING_DEADLINE_MS = 10_000;

type Entry = MetadataRoute.Sitemap[number];

/**
 * Reads pages until the last one, the cap or the deadline. The first page's
 * failure is the section's; a later one ends the section with what it has.
 */
async function readPages<T>(
  fetchPage: (page: number) => Promise<Paginated<T>>,
  maxPages: number,
  deadline: number,
): Promise<T[]> {
  const rows: T[] = [];
  for (let page = 1; page <= maxPages; page += 1) {
    if (page > 1 && Date.now() >= deadline) break;
    let result: Paginated<T>;
    try {
      result = await fetchPage(page);
    } catch (error) {
      if (page === 1) throw error;
      console.error(`Sitemap stopped at page ${page}`, error);
      break;
    }
    rows.push(...result.rows);
    if (!result.meta.next) break;
  }
  return rows;
}

async function productEntries(deadline: number): Promise<Entry[]> {
  const products = await readPages(
    (page) => fetchProducts({ page, page_size: PRODUCT_PAGE_SIZE }),
    MAX_PRODUCT_PAGES,
    deadline,
  );
  return products.map((product) => ({
    url: absoluteUrl(productHref(product)),
    changeFrequency: "daily",
    priority: 0.8,
  }));
}

async function collectionEntries(): Promise<Entry[]> {
  const collections = await fetchCollections();
  return collections.map((collection) => ({
    url: absoluteUrl(`/featured/${collection.slug}`),
    changeFrequency: "weekly",
    priority: 0.6,
  }));
}

async function blogEntries(deadline: number): Promise<Entry[]> {
  const posts = await readPages(fetchBlogPosts, MAX_BLOG_PAGES, deadline);
  return posts.map((post) => ({
    url: absoluteUrl(`/blog/${post.slug}`),
    lastModified: post.published_at,
    changeFrequency: "monthly",
    priority: 0.5,
  }));
}

const FIXED_PAGES: Entry[] = [
  { url: absoluteUrl("/"), changeFrequency: "daily", priority: 1 },
  { url: absoluteUrl("/explore"), changeFrequency: "daily", priority: 0.9 },
  { url: absoluteUrl("/blog"), changeFrequency: "weekly", priority: 0.5 },
  { url: absoluteUrl("/faq"), changeFrequency: "monthly", priority: 0.4 },
];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  await connection();

  const deadline = Date.now() + PAGING_DEADLINE_MS;
  const [products, ...optional] = await Promise.allSettled([
    productEntries(deadline),
    collectionEntries(),
    blogEntries(deadline),
  ]);
  if (products.status === "rejected") throw products.reason;

  return [
    ...FIXED_PAGES,
    ...products.value,
    ...optional.flatMap((section) => {
      if (section.status === "fulfilled") return section.value;
      console.error("Sitemap section dropped", section.reason);
      return [];
    }),
  ];
}
