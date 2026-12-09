/**
 * FAQ and blog fixtures, for `NEXT_PUBLIC_USE_FIXTURES=true`. Shaped to exercise
 * the awkward states: an untopiced FAQ item, a post with no cover and no author,
 * Markdown with a table and an internal link.
 */

import type { Paginated } from "@/lib/envelope";
import { ERROR } from "@/lib/errors";
import { fixtureDelay, fixtureError } from "@/lib/mode";

import type { BlogCard, BlogPost, FaqItem } from "./content.types";

const FAQ: FaqItem[] = [
  {
    id: "0d6c2b1a-3e4f-4a5b-9c8d-7e6f5a4b3c2d",
    question: "Do you deliver outside Kathmandu valley?",
    answer:
      "Yes, anywhere in Nepal. [Message us on WhatsApp](https://wa.me/9779800000000) for a quote.",
    topic: "Delivery",
  },
  {
    id: "7f1e2d3c-4b5a-4c6d-8e7f-9a0b1c2d3e4f",
    question: "Is there a warranty?",
    answer:
      "Every item carries the brand's warranty. See [our warranty](/faq#7f1e2d3c-4b5a-4c6d-8e7f-9a0b1c2d3e4f).",
    topic: "Warranty",
  },
  {
    id: "9a8b7c6d-5e4f-4a3b-8c2d-1e0f9a8b7c6d",
    question: "How long does delivery take?",
    answer:
      "| Where | Time |\n| --- | --- |\n| Kathmandu valley | Same day |\n| Elsewhere | 2–4 days |",
    topic: "Delivery",
  },
  {
    id: "1a2b3c4d-5e6f-4a7b-8c9d-0e1f2a3b4c5d",
    question: "Can I visit the store?",
    answer: "Of course — **New Road, Kathmandu**, every day but Saturday.",
    topic: "",
  },
];

const POSTS: BlogPost[] = [
  {
    slug: "choosing-a-laptop",
    title: "Choosing a laptop for college",
    excerpt: "Start with what you run, then pick the screen.",
    cover_image_url: null,
    author_name: "Microworld team",
    published_at: "2026-12-09T05:30:00Z",
    published_at_bs: {
      year: 2083,
      month: 8,
      day: 23,
      month_name: "Mangsir",
      display: "2083 Mangsir 23",
    },
    body: "# Choosing a laptop\n\nStart with **what you run**.\n\n- Coursework: 16 GB RAM\n- Design: a colour-accurate screen\n\nBrowse [laptops](/explore?category=laptops).",
    seo_title: "",
    seo_description: "",
  },
  {
    slug: "phones-under-50000",
    title: "Phones under 50,000",
    excerpt: "",
    cover_image_url: null,
    author_name: "",
    published_at: "2026-12-01T05:30:00Z",
    published_at_bs: {
      year: 2083,
      month: 8,
      day: 15,
      month_name: "Mangsir",
      display: "2083 Mangsir 15",
    },
    body: "Three picks, ~~four~~.",
    seo_title: "",
    seo_description: "",
  },
];

export async function fetchFaq(): Promise<FaqItem[]> {
  return fixtureDelay(FAQ);
}

export async function fetchBlogPosts(
  page: number,
  pageSize: number,
): Promise<Paginated<BlogCard>> {
  const start = (page - 1) * pageSize;
  const rows: BlogCard[] = POSTS.slice(start, start + pageSize).map((post) => ({
    slug: post.slug,
    title: post.title,
    excerpt: post.excerpt,
    cover_image_url: post.cover_image_url,
    author_name: post.author_name,
    published_at: post.published_at,
    published_at_bs: post.published_at_bs,
  }));
  return fixtureDelay({
    rows,
    meta: {
      count: POSTS.length,
      page,
      page_size: pageSize,
      next: null,
      previous: null,
    },
  });
}

export async function fetchBlogPost(slug: string): Promise<BlogPost> {
  const post = POSTS.find((candidate) => candidate.slug === slug);
  if (!post) fixtureError(ERROR.NOT_FOUND, "Not found.", { status: 404 });
  return fixtureDelay(post);
}
