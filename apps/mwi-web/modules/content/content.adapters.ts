/**
 * Content DTOs → the shapes the featured UI already renders
 * (`modules/featured/types#FeaturedCollection`).
 */

import { mediaUrl } from "@/lib/media";
import type { FeaturedCollection } from "@/modules/featured/types";

import type { CollectionCard, CollectionPublic } from "./content.types";

/** The colour the featured UI used before the API: staff sent `""`. */
const DEFAULT_COLLECTION_COLOR = "dark";

/**
 * A home card or a collection page header as a `FeaturedCollection`. A card has
 * no page title, description or header image, so those fall back to the card's
 * own copy and to nothing.
 */
export function toFeaturedCollection(
  dto: CollectionCard | CollectionPublic,
): FeaturedCollection {
  const page = "page_title" in dto ? dto : null;

  return {
    slug: dto.slug,
    label: dto.label,
    cardTitle: dto.card_title,
    title: page?.page_title || dto.card_title,
    tagline: dto.tagline,
    description: page?.description ?? "",
    headerImage: mediaUrl(page?.header_image_url) ?? "",
    cardImage: mediaUrl(dto.card_image_url) ?? undefined,
    textColor: dto.text_color || DEFAULT_COLLECTION_COLOR,
    actionColor: dto.action_color || DEFAULT_COLLECTION_COLOR,
    // Products come from the listing's `?collection=`, not from here.
    productIds: [],
  };
}
