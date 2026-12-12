import type { Metadata } from "next";

import { Hydrate } from "@/components/Hydrate";
import { getRequestQueryClient } from "@/lib/serverQueryClient";
import { prefetchBlogPosts } from "@/modules/content/content.prefetch";

import { BlogView } from "./BlogView";
import type { ModuleBlogProps } from "./blog.types";
import { pageFrom } from "./blog.utils";

const DESCRIPTION =
  "Buying guides, comparisons and news from the microworld team.";

export async function generateMetadata({
  searchParams,
}: ModuleBlogProps): Promise<Metadata> {
  const page = pageFrom(firstValue((await searchParams).page));
  const path = page === 1 ? "/blog" : `/blog?page=${page}`;
  return {
    title: page === 1 ? "Blog" : `Blog — page ${page}`,
    description: DESCRIPTION,
    alternates: { canonical: path },
    openGraph: { title: "Blog", description: DESCRIPTION, url: path },
  };
}

function firstValue(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

/** The blog list, server-rendered with the requested page of posts. */
export async function ModuleBlog({ searchParams }: ModuleBlogProps) {
  const page = pageFrom(firstValue((await searchParams).page));
  await prefetchBlogPosts(await getRequestQueryClient(), page);

  return (
    <Hydrate>
      <BlogView />
    </Hydrate>
  );
}
