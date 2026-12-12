interface SpecItem {
  label: string;
  value: string;
}

interface RatingBreakdown {
  category: string;
  value: number;
}

interface ColorOption {
  name: string;
  hex: string;
}

interface BreadcrumbItem {
  label: string;
  href: string;
}

export interface PropProductData {
  id: string;
  /** Sales-facing SKU sent to WhatsApp when an order is placed. */
  productCode: string;
  /** Promotion code sent along with the order; empty when no offer runs. */
  offerCode?: string;
  brand: string;
  brandLogo: string;
  breadcrumbs: BreadcrumbItem[];
  shortName: string;
  fullName: string;
  images: string[];
  colorOptions: ColorOption[];
  price: string;
  mrp: string;
  /** When the sale price expires (ISO 8601). Omitted when the price is not a deal. */
  dealEndsAt?: string;
  currency: string;
  inStock: boolean;
  freeShipping: boolean;
  rating: number;
  reviewCount: number;
  ratingAudience: string;
  ratingEmojis: string[];
  ratingBreakdown: RatingBreakdown[];
  videoUrl: string;
  specHighlights: SpecItem[];
  specifications: SpecItem[];
  vatInclusive: boolean;
}

/** The product route's props: `/[group]/[id]`, where `id` is the slug. */
export interface ModuleProductProps {
  params: Promise<{ group: string; id: string }>;
}
