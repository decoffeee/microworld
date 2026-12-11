"use client";

import { Group, Image, SimpleGrid, Stack, Text } from "@peppermint/ui";

import { Countdown } from "@/components/Countdown";
import { ProductCard, type Product } from "@/components/ProductCard";
import { Reveal } from "@/components/Reveal";
import { Section, SectionHeading } from "@/components/Section";
import { GRID, SPACING } from "@/config/theme/tokens";
import { mediaUrl } from "@/lib/media";

import {
  useCampaignProducts,
  useLiveCampaign,
  type CampaignPublic,
} from "../../api/campaign";
import { useSaleProducts } from "../../api/products";

const SALE_BADGE = "Sale";
const DEAL_BADGE = "Deal";

/**
 * The home deals strip.
 *
 * **While a campaign is live it is that campaign's strip**: its name as the
 * title, its headline beside it, its banner and description, a countdown to its
 * end, and its own products at their deal prices. Staff name the campaign in
 * mwi-admin — call it "Deals of the Month" and that is what the strip says.
 *
 * With nothing live (or a campaign whose products have all gone), it falls back
 * to the discount rail: any discounted, in-stock product, biggest cut first.
 * The campaign is checked first so the rail is never fetched just to be thrown
 * away.
 */
export function HomeSale() {
  const campaign = useLiveCampaign();
  const live = campaign.data ?? null;
  const campaignProducts = useCampaignProducts(live?.code ?? null);

  const campaignHasCards =
    live !== null && (campaignProducts.data?.length ?? 0) > 0;
  const campaignSettled =
    campaign.isError ||
    (campaign.isSuccess && (live === null || !campaignProducts.isPending));
  const showRail = campaignSettled && !campaignHasCards;
  const rail = useSaleProducts(showRail);

  if (live && campaignHasCards) {
    return (
      <CampaignStrip campaign={live} products={campaignProducts.data ?? []} />
    );
  }

  return (
    <Section>
      <SectionHeading
        title="This week's sale."
        subtitle="The biggest price cuts right now."
      />
      <CardRail
        badge={SALE_BADGE}
        isLoading={!showRail || rail.isLoading}
        products={rail.data ?? []}
      />
    </Section>
  );
}

interface CampaignStripProps {
  campaign: CampaignPublic;
  products: Product[];
}

function CampaignStrip({ campaign, products }: CampaignStripProps) {
  const banner = mediaUrl(campaign.image_url);

  return (
    <Section>
      <SectionHeading
        subtitle={campaign.headline || undefined}
        title={campaign.name}
      />

      <Stack gap="md" mt="md">
        {banner ? (
          <Reveal>
            {/* The server never crops: the layout decides the shape, and the
                collection banners' height token keeps the two consistent. */}
            <Image
              alt={campaign.headline || campaign.name}
              fit="cover"
              h={SPACING.bannerH}
              src={banner}
              w="100%"
            />
          </Reveal>
        ) : null}

        <Group align="flex-start" gap="md" justify="space-between">
          {campaign.description ? (
            <Text maw={640} size="sm" style={{ whiteSpace: "pre-line" }}>
              {campaign.description}
            </Text>
          ) : null}
          <Countdown
            endsAt={campaign.ends_at}
            expiredLabel="This sale has ended"
            label="Ends in"
            size="sm"
          />
        </Group>
      </Stack>

      <CardRail badge={DEAL_BADGE} isLoading={false} products={products} />
    </Section>
  );
}

interface CardRailProps {
  products: Product[];
  isLoading: boolean;
  badge: string;
}

function CardRail({ products, isLoading, badge }: CardRailProps) {
  const skeletons = Array.from({ length: GRID.railSkeletonCount });

  return (
    <SimpleGrid
      cols={GRID.railCols}
      my={SPACING.blockMy}
      spacing={GRID.spacing}
    >
      {isLoading
        ? skeletons.map((_, index) => (
            <Reveal index={index} key={index}>
              <ProductCard isLoading />
            </Reveal>
          ))
        : products.map((product, index) => (
            <Reveal index={index} key={product.id}>
              <ProductCard badge={badge} product={product} />
            </Reveal>
          ))}
    </SimpleGrid>
  );
}
