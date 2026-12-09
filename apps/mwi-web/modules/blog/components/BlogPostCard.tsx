"use client";

import Link from "next/link";
import { Box, Image, Paper, Skeleton, Stack, Text } from "@peppermint/ui";

import { MEDIA, TYPE } from "@/config/theme/tokens";
import { formatBoth } from "@/lib/bs";
import { mediaUrl } from "@/lib/media";
import type { BlogCard } from "@/modules/content";

interface BlogPostCardProps {
  post?: BlogCard;
  isLoading?: boolean;
}

/** One post in the blog grid: cover, date (AD with its BS twin), title, excerpt, author. */
export function BlogPostCard({ post, isLoading = false }: BlogPostCardProps) {
  if (isLoading || !post) {
    return (
      <Paper withBorder h="100%">
        <Skeleton h={MEDIA.cardImageH} />
        <Stack gap="xs" p={{ base: "md", lg: "lg" }}>
          <Skeleton h={12} w="40%" />
          <Skeleton h={20} w="90%" />
          <Skeleton h={12} w="100%" />
          <Skeleton h={12} w="70%" />
        </Stack>
      </Paper>
    );
  }

  const cover = mediaUrl(post.cover_image_url);
  const date = formatBoth(post.published_at, post.published_at_bs);

  return (
    <Paper
      component={Link}
      href={`/blog/${encodeURIComponent(post.slug)}`}
      withBorder
      h="100%"
      display="block"
      style={{ color: "inherit", textDecoration: "none" }}
    >
      {cover ? (
        <Image src={cover} alt="" h={MEDIA.cardImageH} fit="cover" />
      ) : (
        <Box h={MEDIA.cardImageH} bg="gray.1" aria-hidden />
      )}

      <Stack gap="xs" p={{ base: "md", lg: "lg" }}>
        {date && (
          <Text size="xs" opacity={TYPE.mutedOpacity}>
            {date}
          </Text>
        )}
        <Text component="h2" m={0} fw={600} lh={1.3}>
          {post.title}
        </Text>
        {post.excerpt && (
          <Text size="sm" c="dimmed" lineClamp={3}>
            {post.excerpt}
          </Text>
        )}
        {post.author_name && (
          <Text size="xs" opacity={TYPE.mutedOpacity}>
            {post.author_name}
          </Text>
        )}
      </Stack>
    </Paper>
  );
}
