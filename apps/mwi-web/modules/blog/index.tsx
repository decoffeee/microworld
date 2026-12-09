"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Button,
  Center,
  Group,
  Pagination,
  SimpleGrid,
  Stack,
  Text,
} from "@peppermint/ui";

import { LoadError } from "@/components/LoadError";
import { Reveal } from "@/components/Reveal";
import { Section } from "@/components/Section";
import { GRID, SPACING, TYPE } from "@/config/theme/tokens";
import { BLOG_PAGE_SIZE, useBlogPosts } from "@/modules/content";

import { BlogPostCard } from "./components/BlogPostCard";

/** `?page=`, a whole number from 1; anything else is page 1. */
function pageFrom(value: string | null) {
  const page = Number(value);
  return Number.isInteger(page) && page > 0 ? page : 1;
}

export function ModuleBlog() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const page = pageFrom(searchParams.get("page"));

  const { data, isLoading, isError, refetch, isFetching } = useBlogPosts(page);

  const posts = data?.rows ?? [];
  const total = data?.meta.count ?? 0;
  const totalPages = Math.max(1, Math.ceil(total / BLOG_PAGE_SIZE));

  const goToPage = (next: number) => {
    router.push(next === 1 ? "/blog" : `/blog?page=${next}`);
  };

  return (
    <Section variant="page">
      <Stack gap={SPACING.blockMy}>
        <Group justify="space-between" align="flex-end" py={SPACING.headerPy}>
          <Text component="h1" m={0} fz={TYPE.pageTitle} fw={700}>
            the blog
          </Text>
          <Text
            c="brand.8"
            fz={TYPE.pageTitle}
            fw={700}
            opacity={0.2}
            visibleFrom="lg"
          >
            stories &amp; guides.
          </Text>
        </Group>

        {isError && !data ? (
          <LoadError
            message="We couldn't load the blog."
            onRetry={() => refetch()}
            retrying={isFetching}
          />
        ) : !isLoading && posts.length === 0 ? (
          <Center h={400}>
            {page > 1 ? (
              <Stack align="center" gap="md">
                <Text size="lg" c="dimmed">
                  This page has no posts.
                </Text>
                <Button component={Link} href="/blog" variant="light">
                  Go to the first page
                </Button>
              </Stack>
            ) : (
              <Text size="lg" c="dimmed">
                No posts yet.
              </Text>
            )}
          </Center>
        ) : (
          <Stack gap={SPACING.stackGap}>
            <SimpleGrid cols={GRID.railCols} spacing={GRID.spacing}>
              {isLoading
                ? Array.from({ length: GRID.railSkeletonCount }, (_, idx) => (
                    <Reveal key={idx} index={idx}>
                      <BlogPostCard isLoading />
                    </Reveal>
                  ))
                : posts.map((post, idx) => (
                    <Reveal
                      key={post.slug}
                      index={idx % GRID.railSkeletonCount}
                    >
                      <BlogPostCard post={post} />
                    </Reveal>
                  ))}
            </SimpleGrid>

            {totalPages > 1 && (
              <Center>
                <Pagination
                  value={page}
                  onChange={goToPage}
                  total={totalPages}
                  size="sm"
                  boundaries={2}
                />
              </Center>
            )}
          </Stack>
        )}
      </Stack>
    </Section>
  );
}
