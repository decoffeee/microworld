"use client";

import {
  Button,
  Center,
  Container,
  Divider,
  Grid,
  Loader,
  SimpleGrid,
  useDisclosure,
} from "@peppermint/ui";
import { PlayIcon } from "@peppermint/ui/icons";

import { useEffect, useMemo, useRef } from "react";
import { notFound, useParams } from "next/navigation";

import { ProductHeader } from "./components/ProductHeader";
import { ProductGallery } from "./components/ProductGallery";
import { ProductInfo } from "./components/ProductInfo";
import { ProductSpecHighlights } from "./components/ProductInfo/ProductSpecHighlights";
import { ProductSpecTable } from "./components/ProductInfo/ProductSpecTable";
import { toProductData, useProductDetail } from "./product.api";
import { LoadError } from "@/components/LoadError";
import { ProductCard } from "@/components/ProductCard";
import { Section, SectionHeading } from "@/components/Section";
import { VideoModal } from "@/components/VideoModal";
import { GRID, HERO, SPACING } from "@/config/theme/tokens";
import { ERROR, isApiError } from "@/lib/errors";
import {
  toCardProducts,
  useNavigation,
  useRecordProductView,
} from "@/modules/catalogue";
import { youtubeId } from "@/utils/video";

export function ProductView() {
  /** `/[group]/[id]`: the second segment is the slug; the first is cosmetic. */
  const params = useParams<{ group: string; id: string }>();
  const slug = params?.id ?? "";

  const {
    data: detail,
    isLoading,
    error,
    refetch,
    isFetching,
  } = useProductDetail(slug);
  const { data: departments } = useNavigation();
  const { mutate: recordView } = useRecordProductView();
  const recordedSlug = useRef<string | null>(null);

  const [videoOpened, { open: openVideo, close: closeVideo }] =
    useDisclosure(false);

  const data = useMemo(
    () => (detail ? toProductData(detail, departments) : undefined),
    [detail, departments],
  );
  const relatedProducts = useMemo(
    () => toCardProducts(detail?.related ?? []),
    [detail],
  );

  /** Products without their own film fall back to the home hero reel. */
  const videoId = youtubeId(data?.videoUrl) ?? HERO.videoId;

  /**
   * One view per page open, after the detail read succeeded, in the browser
   * only. The ref keeps strict mode's double effect from counting twice; its
   * failures are ignored by contract.
   */
  useEffect(() => {
    if (!detail || recordedSlug.current === detail.slug) return;
    recordedSlug.current = detail.slug;
    recordView(detail.slug);
  }, [detail, recordView]);

  if (isLoading) {
    return (
      <Center mih={480}>
        <Loader aria-label="Loading product" />
      </Center>
    );
  }

  /*
   * D9: only a real 404 — a draft, archived or unknown product — is "not
   * found". Anything else (the API down, a 500) is a failed read with a retry,
   * so an outage never reads as a missing product.
   */
  if (error) {
    if (isApiError(error) && error.code === ERROR.NOT_FOUND) notFound();
    return (
      <LoadError
        message="We couldn't load this product."
        onRetry={() => refetch()}
        retrying={isFetching}
      />
    );
  }

  if (!data) {
    notFound();
  }

  return (
    <>
      <Divider />

      <nav
        style={{
          position: "sticky",
          top: 0,
          background: "var(--bg-main)",
          zIndex: 99,
        }}
      >
        <ProductHeader product={data} />
        <Divider />
      </nav>

      <Container p={0}>
        <Grid columns={12} gap={0}>
          <Grid.Col span={{ base: 12, md: 7 }}>
            <ProductGallery product={data} />
          </Grid.Col>
          <Grid.Col
            span={{ base: 12, md: 5 }}
            bg="gray.0"
            style={{
              borderLeft: "1px solid var(--mantine-color-gray-3)",
              borderRight: "1px solid var(--mantine-color-gray-3)",
            }}
          >
            <ProductInfo product={data} />

            <Divider />
            <Button
              fullWidth
              variant="light"
              justify="space-between"
              rightSection={<PlayIcon weight="fill" />}
              size="xl"
              style={{ fontSize: "var(--mantine-font-size-md)" }}
              onClick={openVideo}
            >
              Watch product unboxing & reaction
            </Button>

            <ProductSpecHighlights product={data} />
            <ProductSpecTable product={data} />
          </Grid.Col>
        </Grid>
      </Container>

      <Section>
        <SectionHeading
          title="Related Products"
          subtitle="You might also like."
        />

        <SimpleGrid
          cols={GRID.railCols}
          spacing={GRID.spacing}
          my={SPACING.blockMy}
        >
          {isLoading
            ? Array(GRID.railSkeletonCount)
                .fill(null)
                .map((_, idx) => <ProductCard key={idx} isLoading />)
            : relatedProducts.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
        </SimpleGrid>
      </Section>

      <VideoModal
        opened={videoOpened}
        onClose={closeVideo}
        videoId={videoId}
        title={`${data.shortName} — unboxing & reaction`}
      />
    </>
  );
}
