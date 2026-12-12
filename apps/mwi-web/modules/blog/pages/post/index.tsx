import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { Hydrate } from "@/components/Hydrate";
import { authoredTitle } from "@/config/site";
import { ERROR, isApiError } from "@/lib/errors";
import { mediaUrl } from "@/lib/media";
import { getRequestQueryClient } from "@/lib/serverQueryClient";
import type { BlogPost } from "@/modules/content/content.types";
import { fetchBlogPostOnServer } from "@/modules/content/content.prefetch";

import type { ModuleBlogPostProps } from "../../blog.types";
import { BlogPostView } from "./BlogPostView";

/**
 * The post for this request, read once for metadata and page. An unknown or
 * unpublished slug is a real 404; any other failure returns `null` and the
 * browser fetches the post itself.
 */
async function loadPost(slug: string): Promise<BlogPost | null> {
  try {
    return await fetchBlogPostOnServer(await getRequestQueryClient(), slug);
  } catch (thrown) {
    if (isApiError(thrown) && thrown.code === ERROR.NOT_FOUND) notFound();
    return null;
  }
}

export async function generateMetadata({
  params,
}: ModuleBlogPostProps): Promise<Metadata> {
  const { slug } = await params;
  const post = await loadPost(slug);
  if (!post) return { alternates: { canonical: `/blog/${slug}` } };

  // Both SEO fields are `""` when unset: fall back to the title and excerpt.
  const title = post.seo_title || post.title;
  const description = post.seo_description || post.excerpt || undefined;
  const path = `/blog/${post.slug}`;
  const cover = mediaUrl(post.cover_image_url);

  return {
    title: authoredTitle(title),
    description,
    alternates: { canonical: path },
    openGraph: {
      type: "article",
      title,
      description,
      url: path,
      publishedTime: post.published_at,
      authors: post.author_name ? [post.author_name] : undefined,
      images: cover ? [{ url: cover, alt: post.title }] : undefined,
    },
  };
}

/** One post, server-rendered. */
export async function ModuleBlogPost({ params }: ModuleBlogPostProps) {
  const { slug } = await params;
  await loadPost(slug);

  return (
    <Hydrate>
      <BlogPostView />
    </Hydrate>
  );
}
