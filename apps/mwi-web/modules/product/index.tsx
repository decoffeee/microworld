"use client";

import {
  Button,
  Container,
  Divider,
  Grid,
  SimpleGrid,
  useDisclosure,
} from "@peppermint/ui";
import { PlayIcon } from "@peppermint/ui/icons";

import { notFound } from "next/navigation";
import { useQuery } from "@tanstack/react-query";

import { ProductHeader } from "./components/ProductHeader";
import { ProductGallery } from "./components/ProductGallery";
import { ProductInfo } from "./components/ProductInfo";
import { ProductSpecHighlights } from "./components/ProductInfo/ProductSpecHighlights";
import { ProductSpecTable } from "./components/ProductInfo/ProductSpecTable";
import { getProductData } from "./product.api";
import { usePopularProducts } from "@/modules/home/api/products";
import { ProductCard } from "@/components/ProductCard";
import { Section, SectionHeading } from "@/components/Section";
import { VideoModal } from "@/components/VideoModal";
import { GRID, HERO, SPACING } from "@/config/theme/tokens";
import { youtubeId } from "@/utils/video";

export function ModuleProduct() {
  const { data, isLoading } = useQuery({
    queryKey: ["product", "id"],
    queryFn: () => getProductData("asus-rog-zephyrus-g16-2025-gu605"),
  });

  const { data: relatedProducts = [], isLoading: relatedLoading } =
    usePopularProducts();

  const [videoOpened, { open: openVideo, close: closeVideo }] =
    useDisclosure(false);

  /** Products without their own film fall back to the home hero reel. */
  const videoId = youtubeId(data?.videoUrl) ?? HERO.videoId;

  if (isLoading) {
    return <>Loading ...</>;
  }

  /*
   * No product for that slug.
   *
   * The `initialData` block that used to sit on the query above hid this case: it
   * handed every consumer an object with empty arrays and no `shortName`, `price` or
   * `brand`, so an unknown slug rendered a blank product page that looked like a
   * styling bug rather than a missing product. Removing it surfaced the real
   * branch — which is what the live endpoint does too, since it 404s on a draft or
   * archived product.
   */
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
          {relatedLoading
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
