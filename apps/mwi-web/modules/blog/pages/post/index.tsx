"use client";

import Link from "next/link";
import { notFound, useParams } from "next/navigation";
import {
  Button,
  Container,
  Image,
  Skeleton,
  Stack,
  Text,
} from "@peppermint/ui";
import { ArrowLeftIcon } from "@peppermint/ui/icons";

import { LoadError } from "@/components/LoadError";
import { Markdown } from "@/components/Markdown";
import { Section } from "@/components/Section";
import { SPACING, TYPE } from "@/config/theme/tokens";
import { formatBoth } from "@/lib/bs";
import { ERROR, isApiError } from "@/lib/errors";
import { mediaUrl } from "@/lib/media";
import { useBlogPost } from "@/modules/content";

function PostSkeleton() {
  return (
    <Stack gap="md" aria-busy="true" aria-label="Loading post">
      <Skeleton h={40} w="80%" />
      <Skeleton h={14} w="40%" />
      {Array.from({ length: 6 }, (_, idx) => (
        <Skeleton key={idx} h={14} w={idx % 3 === 2 ? "60%" : "100%"} />
      ))}
    </Stack>
  );
}

/** `/blog/<slug>`: one post in a narrow reading column. */
export function ModuleBlogPost() {
  const params = useParams<{ slug: string }>();
  const slug = params?.slug ?? "";

  const {
    data: post,
    isLoading,
    error,
    refetch,
    isFetching,
  } = useBlogPost(slug);

  if (isApiError(error) && error.code === ERROR.NOT_FOUND) notFound();

  const byline = post
    ? [post.author_name, formatBoth(post.published_at, post.published_at_bs)]
        .filter(Boolean)
        .join(" · ")
    : "";
  const cover = mediaUrl(post?.cover_image_url);

  return (
    <Section variant="page">
      <Container size="sm" p={0}>
        <Stack gap={SPACING.stackGap}>
          <Button
            component={Link}
            href="/blog"
            size="xs"
            h={40}
            variant="light"
            leftSection={<ArrowLeftIcon aria-hidden />}
            style={{ alignSelf: "flex-start" }}
          >
            Back to Blog
          </Button>

          {isLoading && <PostSkeleton />}

          {error && !post && (
            <LoadError
              message="We couldn't load this post."
              onRetry={() => refetch()}
              retrying={isFetching}
            />
          )}

          {post && (
            <Stack component="article" gap="lg">
              <Stack gap="xs">
                <Text
                  component="h1"
                  m={0}
                  fz={TYPE.pageTitle}
                  fw={700}
                  lh={1.15}
                >
                  {post.title}
                </Text>
                {byline && (
                  <Text size="sm" opacity={TYPE.mutedOpacity}>
                    {byline}
                  </Text>
                )}
              </Stack>

              {/* No alt-text field in the API: the title describes the cover. */}
              {cover && <Image src={cover} alt={post.title} w="100%" />}

              <Markdown>{post.body}</Markdown>
            </Stack>
          )}
        </Stack>
      </Container>
    </Section>
  );
}
