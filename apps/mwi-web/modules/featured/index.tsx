import type { Metadata } from "next";

import { Hydrate } from "@/components/Hydrate";
import { getRequestQueryClient } from "@/lib/serverQueryClient";
import { prefetchProducts } from "@/modules/catalogue/catalogue.prefetch";
import { toFeaturedCollection } from "@/modules/content/content.adapters";
import { fetchCollectionOnServer } from "@/modules/content/content.prefetch";
import { emptyLookup, toProductQuery } from "@/modules/explore/explore.utils";
import { DEFAULT_FILTERS } from "@/modules/explore/types";

import { FeaturedView } from "./FeaturedView";
import {
  getFeaturedCollection,
  type FeaturedCollection,
  type ModuleFeaturedProps,
} from "./types";

/**
 * What the page will show for this slug, the way `useFeaturedCollection`
 * decides it: the live collection, else the built-in one of that slug, else
 * nothing. `undefined` when the read failed (the browser retries it).
 */
async function loadCollection(slug: string): Promise<
  | {
      collection: FeaturedCollection | null;
      isLive: boolean;
    }
  | undefined
> {
  const live = await fetchCollectionOnServer(
    await getRequestQueryClient(),
    slug,
  );
  if (live === undefined) return undefined;
  if (live) return { collection: toFeaturedCollection(live), isLive: true };
  return { collection: getFeaturedCollection(slug) ?? null, isLive: false };
}

export async function generateMetadata({
  params,
}: ModuleFeaturedProps): Promise<Metadata> {
  const { slug } = await params;
  const path = `/featured/${slug}`;
  const loaded = await loadCollection(slug);
  if (!loaded) return { alternates: { canonical: path } };

  const { collection } = loaded;
  // An ended collection keeps its friendly "no longer available" page, but is
  // kept out of the index.
  if (!collection) {
    return {
      title: "Collection",
      alternates: { canonical: path },
      robots: { index: false },
    };
  }

  const description = collection.description || collection.tagline || undefined;
  const image = collection.headerImage || collection.cardImage;

  return {
    title: collection.title,
    description,
    alternates: { canonical: path },
    openGraph: {
      title: collection.title,
      description,
      url: path,
      images: image ? [{ url: image, alt: collection.title }] : undefined,
    },
  };
}

/**
 * A featured collection, server-rendered with its header and its first page of
 * products — the query `FeaturedView` asks first: the collection's curated order
 * when it is live, the unscoped catalogue under a built-in header otherwise.
 */
export async function ModuleFeatured({ params }: ModuleFeaturedProps) {
  const { slug } = await params;
  const loaded = await loadCollection(slug);

  if (loaded?.collection) {
    const query = toProductQuery(
      {
        search: "",
        filters: DEFAULT_FILTERS,
        sort: "release_date",
        page: 1,
        scope: loaded.isLive ? { collection: slug } : {},
        defaultSortIsCurated: loaded.isLive,
      },
      emptyLookup(),
    );
    await prefetchProducts(await getRequestQueryClient(), {
      ...query,
      include_facets: true,
    });
  }

  return (
    <Hydrate>
      <FeaturedView />
    </Hydrate>
  );
}
