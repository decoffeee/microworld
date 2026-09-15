import { useQuery } from "@tanstack/react-query";
import type {
  Product,
  ProductsListResponse,
  ExploreFilters,
  SortOption,
} from "../types";
import { PAGE_SIZE } from "../types";

export const DUMMY_PRODUCTS: Product[] = [
  {
    id: "1",
    title: "ASUS ROG Zephyrus G16",
    description:
      "Intel Core i9, RTX 4090, 32GB RAM, 1TB SSD, 16-inch QHD+ display",
    price: 299900,
    originalPrice: 349900,
    image:
      "https://skullcandy.co.nz/cdn/shop/files/RailTrueBlackBuyBox1.png?v=1721776488",
    colors: ["#1C1C1C", "#383838"],
  },
  {
    id: "2",
    title: "Apple MacBook Pro 14-inch",
    description: "M4 Pro, 16GB unified memory, 512GB SSD, Space Gray finish",
    price: 219900,
    originalPrice: 249900,
    image:
      "https://skullcandy.co.nz/cdn/shop/files/RailTrueBlackBuyBox1.png?v=1721776488",
    colors: ["#1C1C1C", "#C0C0C0"],
  },
  {
    id: "3",
    title: "Dell XPS 15",
    description:
      "Intel Core Ultra 9, RTX 4070, 32GB RAM, 1TB SSD, OLED touch display",
    price: 249900,
    originalPrice: 279900,
    image:
      "https://skullcandy.co.nz/cdn/shop/files/RailTrueBlackBuyBox1.png?v=1721776488",
    colors: ["#424242", "#F0F8FF"],
  },
  {
    id: "4",
    title: "Lenovo ThinkPad X1 Carbon",
    description:
      "Intel Core i7, 16GB RAM, 512GB SSD, Business ultrabook with 14-inch FHD display",
    price: 149900,
    originalPrice: 179900,
    image:
      "https://skullcandy.co.nz/cdn/shop/files/RailTrueBlackBuyBox1.png?v=1721776488",
    colors: ["#1C1C1C"],
  },
  {
    id: "5",
    title: "HP Pavilion 15",
    description:
      "AMD Ryzen 7, RTX 3050, 16GB RAM, 512GB SSD, Budget gaming laptop",
    price: 89900,
    originalPrice: 119900,
    image:
      "https://skullcandy.co.nz/cdn/shop/files/RailTrueBlackBuyBox1.png?v=1721776488",
    colors: ["#424242", "#FFD700"],
  },
  {
    id: "6",
    title: "MSI Raider GE66",
    description:
      "Intel Core i9, RTX 4080, 32GB RAM, 1TB SSD, 15.6-inch 240Hz gaming display",
    price: 349900,
    originalPrice: 399900,
    image:
      "https://skullcandy.co.nz/cdn/shop/files/RailTrueBlackBuyBox1.png?v=1721776488",
    colors: ["#1C1C1C", "#663399"],
  },
  {
    id: "7",
    title: "Acer Swift 5",
    description:
      "Intel Core i5, 8GB RAM, 512GB SSD, Lightweight ultrabook at 0.99kg",
    price: 59900,
    originalPrice: 79900,
    image:
      "https://skullcandy.co.nz/cdn/shop/files/RailTrueBlackBuyBox1.png?v=1721776488",
    colors: ["#C0C0C0", "#383838"],
  },
  {
    id: "8",
    title: "ASUS VivoBook 15",
    description:
      "AMD Ryzen 5, 8GB RAM, 256GB SSD, Budget-friendly everyday laptop",
    price: 49900,
    originalPrice: 64900,
    image:
      "https://skullcandy.co.nz/cdn/shop/files/RailTrueBlackBuyBox1.png?v=1721776488",
    colors: ["#FFD700", "#191970"],
  },
  {
    id: "9",
    title: "Lenovo Legion 5 Pro",
    description:
      "Intel Core i7, RTX 4070, 32GB RAM, 1TB SSD, 16-inch WQXGA gaming display",
    price: 199900,
    originalPrice: 239900,
    image:
      "https://skullcandy.co.nz/cdn/shop/files/RailTrueBlackBuyBox1.png?v=1721776488",
    colors: ["#1C1C1C"],
  },
  {
    id: "10",
    title: "Apple MacBook Air M3",
    description:
      "M3 chip, 8GB unified memory, 256GB SSD, Ultra-thin aluminum design",
    price: 119900,
    originalPrice: 139900,
    image:
      "https://skullcandy.co.nz/cdn/shop/files/RailTrueBlackBuyBox1.png?v=1721776488",
    colors: ["#C0C0C0", "#FFD700", "#1C1C1C"],
  },
  {
    id: "11",
    title: "Dell Inspiron 16",
    description:
      "Intel Core i5, 16GB RAM, 512GB SSD, 16-inch display, great for content creation",
    price: 99900,
    originalPrice: 129900,
    image:
      "https://skullcandy.co.nz/cdn/shop/files/RailTrueBlackBuyBox1.png?v=1721776488",
    colors: ["#383838", "#C0C0C0"],
  },
  {
    id: "12",
    title: "HP Envy 13",
    description:
      "Intel Core i7, 16GB RAM, 512GB SSD, Premium ultrabook with 13.3-inch display",
    price: 139900,
    originalPrice: 169900,
    image:
      "https://skullcandy.co.nz/cdn/shop/files/RailTrueBlackBuyBox1.png?v=1721776488",
    colors: ["#C0C0C0", "#1C1C1C"],
  },
];

async function getProductsList(
  _search?: string,
  _filters?: Partial<ExploreFilters>,
  _sort?: SortOption,
  _page?: number,
): Promise<ProductsListResponse> {
  // Stub API — returns all dummy products
  // Real implementation will apply search, filters, sort, and pagination
  return {
    items: DUMMY_PRODUCTS,
    total: DUMMY_PRODUCTS.length,
    page: 1,
    pageSize: PAGE_SIZE,
  };
}

export function useProductsList(
  search?: string,
  filters?: Partial<ExploreFilters>,
  sort?: SortOption,
  page: number = 1,
) {
  return useQuery({
    queryKey: ["explore-products", search, filters, sort, page],
    queryFn: () => getProductsList(search, filters, sort, page),
    staleTime: 1000 * 60 * 5,
  });
}
