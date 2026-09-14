export interface Product {
  id: string;
  title: string;
  description: string;
  price: number;
  originalPrice?: number;
  image: string;
  colors?: string[];
}

export interface ProductsListResponse {
  items: Product[];
  total: number;
  page: number;
  pageSize: number;
}

export type SortOption =
  "release_date" | "price_asc" | "price_desc" | "rating" | "popularity";

export interface ExploreFilters {
  brands: string[];
  categories: string[];
  colors: string[];
  releaseYears: number[];
  processors: string[];
  ram: string[];
  storage: string[];
  priceRange: [number, number];
}

export const DEFAULT_FILTERS: ExploreFilters = {
  brands: [],
  categories: [],
  colors: [],
  releaseYears: [],
  processors: [],
  ram: [],
  storage: [],
  priceRange: [0, 600000],
};

export const FILTER_OPTIONS = {
  brands: ["ASUS", "Acer", "Lenovo", "HP", "Dell", "MSI", "Apple"],
  categories: [
    "Gaming",
    "Ultrabook",
    "Business",
    "Workstation",
    "Budget",
    "Professional",
  ],
  colors: [
    { name: "Space Gray", hex: "#424242" },
    { name: "Silver", hex: "#C0C0C0" },
    { name: "Gold", hex: "#FFD700" },
    { name: "Midnight Blue", hex: "#191970" },
    { name: "Graphite", hex: "#383838" },
    { name: "Pearl White", hex: "#F0F8FF" },
    { name: "Matte Black", hex: "#1C1C1C" },
    { name: "Deep Purple", hex: "#663399" },
  ],
  releaseYears: [2023, 2024, 2025],
  processors: [
    "Intel Core i5",
    "Intel Core i7",
    "Intel Core i9",
    "Intel Core Ultra 5",
    "Intel Core Ultra 7",
    "Intel Core Ultra 9",
    "AMD Ryzen 5",
    "AMD Ryzen 7",
    "AMD Ryzen 9",
    "Apple M3",
    "Apple M4 Pro",
  ],
  ram: ["8GB", "16GB", "24GB", "32GB", "64GB"],
  storage: ["256GB", "512GB", "1TB", "2TB"],
};

export const SORT_OPTIONS: { value: SortOption; label: string }[] = [
  { value: "release_date", label: "Newest" },
  { value: "price_asc", label: "Price: Low to High" },
  { value: "price_desc", label: "Price: High to Low" },
  { value: "rating", label: "Top Rated" },
  { value: "popularity", label: "Most Popular" },
];

export const PRICE_MAX = 600000;
export const PAGE_SIZE = 12;
