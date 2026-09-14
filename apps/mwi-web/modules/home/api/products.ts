import { useQuery } from "@tanstack/react-query";
import type { Product } from "@/components/ProductCard";

// API endpoints
const FEATURED_ENDPOINT = "/api/products/featured";
const POPULAR_ENDPOINT = "/api/products/popular";
const SALE_ENDPOINT = "/api/products/sale";
const CATEGORIES_ENDPOINT = "/api/products/categories";

// Dummy product data
const DUMMY_PRODUCTS: Product[] = [
  {
    id: "1",
    title: "Skull Candy Rail True Wireless",
    description:
      "Skullcandy Rail Wireless Earbuds, Bluetooth Headphones, Noise Isolating Fit, Up to 42 Hours Battery, Resistant, Microphone for calls",
    price: 13444,
    originalPrice: 16999,
    image:
      "https://skullcandy.co.nz/cdn/shop/files/RailTrueBlackBuyBox1.png?v=1721776488",
    colors: ["#111", "#333", "#555"],
  },
  {
    id: "2",
    title: "Sony WH-CH720N Headphones",
    description:
      "Premium noise-cancelling wireless headphones with 35-hour battery life and exceptional audio quality",
    price: 12999,
    originalPrice: 15999,
    image:
      "https://skullcandy.co.nz/cdn/shop/files/RailTrueBlackBuyBox1.png?v=1721776488",
    colors: ["#000", "#1a1a1a", "#2d2d2d"],
  },
  {
    id: "3",
    title: "Apple AirPods Pro Max",
    description:
      "Premium spatial audio with dynamic head tracking and industry-leading noise cancellation",
    price: 54900,
    originalPrice: 64900,
    image:
      "https://skullcandy.co.nz/cdn/shop/files/RailTrueBlackBuyBox1.png?v=1721776488",
    colors: ["#C0C0C0", "#FFD700", "#000"],
  },
  {
    id: "4",
    title: "Beats Studio Pro",
    description:
      "Professional-grade audio with dynamic noise cancellation and 40-hour battery life",
    price: 38900,
    originalPrice: 45000,
    image:
      "https://skullcandy.co.nz/cdn/shop/files/RailTrueBlackBuyBox1.png?v=1721776488",
    colors: ["#000", "#888", "#111"],
  },
  {
    id: "5",
    title: "JBL Flip 6 Bluetooth Speaker",
    description:
      "Portable waterproof speaker with powerful JBL Pro Sound and up to 12-hour playtime",
    price: 9999,
    originalPrice: 12999,
    image:
      "https://skullcandy.co.nz/cdn/shop/files/RailTrueBlackBuyBox1.png?v=1721776488",
    colors: ["#FF0000", "#0000FF", "#000"],
  },
  {
    id: "6",
    title: "Samsung Galaxy Buds2",
    description:
      "True wireless earbuds with adaptive noise cancellation and 29-hour total battery life",
    price: 11999,
    originalPrice: 14999,
    image:
      "https://skullcandy.co.nz/cdn/shop/files/RailTrueBlackBuyBox1.png?v=1721776488",
    colors: ["#000", "#FFF", "#666"],
  },
  {
    id: "7",
    title: "Samsung Galaxy Buds2",
    description:
      "True wireless earbuds with adaptive noise cancellation and 29-hour total battery life",
    price: 11999,
    originalPrice: 14999,
    image:
      "https://skullcandy.co.nz/cdn/shop/files/RailTrueBlackBuyBox1.png?v=1721776488",
    colors: ["#000", "#FFF", "#666"],
  },
  {
    id: "8",
    title: "Samsung Galaxy Buds2",
    description:
      "True wireless earbuds with adaptive noise cancellation and 29-hour total battery life",
    price: 11999,
    originalPrice: 14999,
    image:
      "https://skullcandy.co.nz/cdn/shop/files/RailTrueBlackBuyBox1.png?v=1721776488",
    colors: ["#000", "#FFF", "#666"],
  },
  {
    id: "9",
    title: "Samsung Galaxy Buds2",
    description:
      "True wireless earbuds with adaptive noise cancellation and 29-hour total battery life",
    price: 11999,
    originalPrice: 14999,
    image:
      "https://skullcandy.co.nz/cdn/shop/files/RailTrueBlackBuyBox1.png?v=1721776488",
    colors: ["#000", "#FFF", "#666"],
  },
  {
    id: "10",
    title: "Samsung Galaxy Buds2",
    description:
      "True wireless earbuds with adaptive noise cancellation and 29-hour total battery life",
    price: 11999,
    originalPrice: 14999,
    image:
      "https://skullcandy.co.nz/cdn/shop/files/RailTrueBlackBuyBox1.png?v=1721776488",
    colors: ["#000", "#FFF", "#666"],
  },
];

// Temporary mock data - replace with actual axios calls
async function fetchFeaturedProducts(): Promise<Product[]> {
  return DUMMY_PRODUCTS.slice(0, 3);
}

/** The sale rail is a fixed five-across row, so it never returns more. */
async function fetchSaleProducts(): Promise<Product[]> {
  return DUMMY_PRODUCTS.slice(0, 5);
}

async function fetchPopularProducts(): Promise<Product[]> {
  return DUMMY_PRODUCTS;
}

async function fetchCategoryProducts(): Promise<Product[]> {
  return DUMMY_PRODUCTS;
}

// TanStack Query hooks
export function useFeaturedProducts() {
  return useQuery({
    queryKey: ["featured-products"],
    queryFn: fetchFeaturedProducts,
    staleTime: 1000 * 60 * 5, // 5 minutes
  });
}

export function useSaleProducts() {
  return useQuery({
    queryKey: ["sale-products"],
    queryFn: fetchSaleProducts,
    staleTime: 1000 * 60 * 5,
  });
}

export function usePopularProducts() {
  return useQuery({
    queryKey: ["popular-products"],
    queryFn: fetchPopularProducts,
    staleTime: 1000 * 60 * 5,
  });
}

export function useCategoryProducts() {
  return useQuery({
    queryKey: ["category-products"],
    queryFn: fetchCategoryProducts,
    staleTime: 1000 * 60 * 5,
  });
}
