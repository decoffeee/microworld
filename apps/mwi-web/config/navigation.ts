/**
 * Catalogue behind the nav's category menus.
 *
 * Every quick option resolves to the explore page, because that is the only
 * listing surface the site has. `q` seeds the explore search box and `brand`
 * seeds its brand filter — see `modules/explore` for the parameters it reads.
 */

/** Google Maps pin for the physical shop, behind the nav's "Visit Store". */
export const STORE_MAP_URL = "https://maps.app.goo.gl/XbVCVPMpmadmu1U37";

export const EXPLORE_QUERY_PARAM = "q";
export const EXPLORE_BRAND_PARAM = "brand";

/** Builds an explore URL from the terms a quick option stands for. */
export function exploreHref(query: string, brand?: string) {
  const params = new URLSearchParams({ [EXPLORE_QUERY_PARAM]: query });
  if (brand) params.set(EXPLORE_BRAND_PARAM, brand);
  return `/explore?${params.toString()}`;
}

/** Catalogue scope params: slugs, exactly as the listing API takes them. */
export const EXPLORE_CATEGORY_PARAM = "category";
export const EXPLORE_DEPARTMENT_PARAM = "department";
export const EXPLORE_BRANDS_PARAM = "brands";

/**
 * An explore URL scoped by slug: a category, a department and/or brands. The
 * explore page forwards these to the listing as-is.
 */
export function exploreScopeHref(scope: {
  category?: string;
  department?: string;
  brands?: string[];
}) {
  const params = new URLSearchParams();
  if (scope.category) params.set(EXPLORE_CATEGORY_PARAM, scope.category);
  if (scope.department) params.set(EXPLORE_DEPARTMENT_PARAM, scope.department);
  if (scope.brands && scope.brands.length > 0) {
    params.set(EXPLORE_BRANDS_PARAM, scope.brands.join(","));
  }
  const query = params.toString();
  return query ? `/explore?${query}` : "/explore";
}

export interface NavQuickLink {
  label: string;
  href: string;
}

export interface NavColumn {
  title: string;
  /** Set on the first column, which is typeset large like a menu's headline. */
  lead?: boolean;
  links: NavQuickLink[];
}

export interface NavCategory {
  id: string;
  label: string;
  columns: NavColumn[];
}

/** Turns a list of labels into quick links that search for their own text. */
function search(labels: string[]): NavQuickLink[] {
  return labels.map((label) => ({ label, href: exploreHref(label) }));
}

/** Turns brand names into quick links that pre-select the brand filter. */
function byBrand(category: string, brands: string[]): NavQuickLink[] {
  return brands.map((brand) => ({
    label: brand,
    href: exploreHref(category, brand),
  }));
}

export const NAV_CATEGORIES: NavCategory[] = [
  {
    id: "laptops",
    label: "Laptops",
    columns: [
      {
        title: "Explore Laptops",
        lead: true,
        links: search([
          "All Laptops",
          "Gaming Laptops",
          "Ultrabooks",
          "Business Laptops",
          "Workstations",
          "Budget Laptops",
          "MacBooks",
        ]),
      },
      {
        title: "Shop by brand",
        links: byBrand("Laptops", [
          "ASUS",
          "Acer",
          "Lenovo",
          "HP",
          "Dell",
          "MSI",
          "Apple",
        ]),
      },
      {
        title: "More from Laptops",
        links: search([
          "Laptop Deals",
          "Student Offers",
          "Extended Warranty",
          "Laptop Servicing",
          "Trade In",
          "Bulk Orders",
        ]),
      },
    ],
  },
  {
    id: "desktops",
    label: "Desktops",
    columns: [
      {
        title: "Explore Desktops",
        lead: true,
        links: search([
          "All Desktops",
          "Gaming PCs",
          "All-in-Ones",
          "Mini PCs",
          "Workstations",
          "Custom Builds",
        ]),
      },
      {
        title: "Shop by use",
        links: search([
          "Gaming Rigs",
          "Content Creation",
          "Office Work",
          "Home Use",
          "Servers and NAS",
        ]),
      },
      {
        title: "More from Desktops",
        links: search([
          "Build Your PC",
          "Desktop Deals",
          "Financing",
          "PC Servicing",
          "Corporate Supply",
        ]),
      },
    ],
  },
  {
    id: "monitors",
    label: "Monitors",
    columns: [
      {
        title: "Explore Monitors",
        lead: true,
        links: search([
          "All Monitors",
          "Gaming Monitors",
          "4K Monitors",
          "Ultrawide Monitors",
          "Colour-Accurate Monitors",
          "Portable Monitors",
        ]),
      },
      {
        title: "Shop by size",
        links: search([
          "24 inch",
          "27 inch",
          "32 inch",
          "34 inch Ultrawide",
          "40 inch and above",
        ]),
      },
      {
        title: "More from Monitors",
        links: search([
          "Monitor Arms and Stands",
          "Cables and Adapters",
          "Panel Guide",
          "Warranty and Support",
        ]),
      },
    ],
  },
  {
    id: "mobiles",
    label: "Mobiles",
    columns: [
      {
        title: "Explore Mobiles",
        lead: true,
        links: search([
          "All Mobiles",
          "Flagship Phones",
          "Mid-range Phones",
          "Budget Phones",
          "Foldables",
          "Tablets",
        ]),
      },
      {
        title: "Shop by brand",
        links: byBrand("Mobiles", [
          "Apple",
          "Samsung",
          "Google",
          "OnePlus",
          "Xiaomi",
          "Nothing",
        ]),
      },
      {
        title: "More from Mobiles",
        links: search([
          "Cases and Covers",
          "Screen Protection",
          "Chargers and Cables",
          "Trade In",
          "Mobile Repairs",
        ]),
      },
    ],
  },
  {
    id: "components",
    label: "Components",
    columns: [
      {
        title: "Explore Components",
        lead: true,
        links: search([
          "All Components",
          "Processors",
          "Graphics Cards",
          "Motherboards",
          "Memory",
          "Storage and SSDs",
          "Power Supplies",
          "Cases and Cooling",
        ]),
      },
      {
        title: "Shop by brand",
        links: byBrand("Components", [
          "Intel",
          "AMD",
          "NVIDIA",
          "ASUS",
          "MSI",
          "Corsair",
        ]),
      },
      {
        title: "More from Components",
        links: search([
          "PC Build Service",
          "Compatibility Check",
          "Upgrade Guide",
          "Business Supply",
        ]),
      },
    ],
  },
  {
    id: "accessories",
    label: "Accessories",
    columns: [
      {
        title: "Explore Accessories",
        lead: true,
        links: search([
          "All Accessories",
          "Keyboards",
          "Mice",
          "Headphones and Audio",
          "Webcams",
          "Docks and Hubs",
          "Networking",
        ]),
      },
      {
        title: "Shop by use",
        links: search([
          "Gaming Gear",
          "Work From Home",
          "Studio and Creator",
          "Travel Essentials",
        ]),
      },
      {
        title: "More from Accessories",
        links: search([
          "Deals under Rs. 5,000",
          "Gift Cards",
          "Bundles",
          "Warranty and Support",
        ]),
      },
    ],
  },
];

/** Nav entries that are plain links rather than category menus. */
export const NAV_PAGES: NavQuickLink[] = [
  { label: "Explore", href: "/explore" },
];
