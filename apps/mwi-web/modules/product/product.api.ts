import type { PropProductData } from "./types";

const IMAGE_URL =
  "https://cdn11.bigcommerce.com/s-8ek7z3h3jn/images/stencil/1280x1280/products/11942/76396/asus-rog-zephyrus-oledg14-gaming-laptop-or-amd-ryzen-9-processor-or-16gb-ram-or-1tb-ssd-or-sga403uh-qs018w__76839.1758252212.png?c=1";

/*
 * Fixture data, replaced in Phase 3e by GET /inventory/public/products/<slug>/.
 * The return is `PropProductData | undefined` because an unknown slug has no entry —
 * which is also what the real endpoint does with a draft or archived product (404).
 */
const getProductData = (slug: string): PropProductData | undefined => {
  const x = {
    "asus-rog-zephyrus-g16-2025-gu605": {
      id: "asus-rog-zephyrus-g16-2025-gu605",
      productCode: "MW-ASUS-GU605-32-1TB",
      offerCode: "MWOFF25",
      brand: "ASUS",
      brandLogo:
        "https://upload.wikimedia.org/wikipedia/commons/thumb/a/a1/Acer_Logo.svg/960px-Acer_Logo.svg.png?_=20090427212749",
      breadcrumbs: [
        { label: "Asus", href: "#" },
        { label: "Zephyrus", href: "#" },
        { label: "ASUS ROG Zephyrus", href: "#" },
      ],
      shortName: "ASUS ROG Zephyrus G16 - 2025 Edition",
      fullName:
        'Asus ROG Zephyrus G16 2025 GU605 Intel Core Ultra 9 Processor 285H | RTX 5070ti | 32GB RAM | 1 TB SSD | 16" 2.5K (2560 x 1600) OLED 240Hz | 2 Year Warranty',
      images: [IMAGE_URL, IMAGE_URL, IMAGE_URL, IMAGE_URL, IMAGE_URL],
      colorOptions: [
        { name: "Eclipse Gray", hex: "#111" },
        { name: "Platinum White", hex: "#eee" },
      ],
      price: "4,38,000",
      mrp: "4,81,900",
      dealEndsAt: "2026-09-30T23:59:59+05:45",
      currency: "रु",
      inStock: true,
      freeShipping: true,
      rating: 0,
      reviewCount: 0,
      ratingAudience: "for audience that needs powerful graphics",
      ratingEmojis: ["👾", "👾", "👾"],
      ratingBreakdown: [
        { category: "General Use", value: 4 },
        { category: "Gaming", value: 5 },
        { category: "Docs & Email", value: 3 },
        { category: "Creatives", value: 4 },
        { category: "Development", value: 4 },
        { category: "AI", value: 5 },
      ],
      videoUrl: "#",
      specHighlights: [
        { label: "Model", value: "Asus ROG Zephyrus G16 2025 GU605" },
        {
          label: "Processor",
          value: "Intel® Core™ Ultra 9 Processor 285H 2.9 GHz",
        },
        { label: "RAM", value: "32GB LPDDR5X 7467" },
        { label: "Storage", value: "1TB PCIe 4.0 NVMe SSD" },
        { label: "Display", value: '16" 2.5K OLED 240Hz' },
        { label: "Graphics", value: "NVIDIA® GeForce RTX™ 5070 Ti 12GB GDDR7" },
      ],
      specifications: [
        { label: "Brand", value: "ASUS" },
        {
          label: "CPU",
          value:
            "Intel® Core™ Ultra 9 Processor 285H 2.9 GHz (24MB Cache, up to 5.4 GHz, 16 cores, 16 Threads); Intel® AI Boost NPU up to 13TOPS",
        },
        {
          label: "Graphics",
          value:
            "NVIDIA® GeForce RTX™ 5070 Ti Laptop GPU — ROG Boost: 1565MHz* at 115W (1515MHz Boost Clock+50MHz OC, 95W+20W Dynamic Boost) — 12GB GDDR7",
        },
        {
          label: "Neural Processor",
          value: "Intel® AI Boost NPU up to 13TOPS",
        },
        {
          label: "Memory",
          value:
            "32GB LPDDR5X 7467 on board (Max Capacity: 64GB, supports dual channel)",
        },
        { label: "Camera", value: "1080P FHD IR Camera for Windows Hello" },
        {
          label: "Display",
          value:
            "2.5K (2560 x 1600, WQXGA) OLED 16:10 — DCI-P3: 100% — Pantone Validated — Dolby Vision HDR",
        },
        { label: "Type", value: "Gaming Laptop" },
        {
          label: "Connections",
          value:
            "1x 3.5mm Combo Audio Jack — 1x HDMI 2.1 FRL — 2x USB 3.2 Gen 2 Type-A — 1x USB 3.2 Gen 2 Type-C (DP / PD / G-SYNC) — 1x Thunderbolt™ 4 (DP / PD) — 1x SD Card Reader (UHS-II, 312MB/s)",
        },
        {
          label: "Networking",
          value:
            "Wi-Fi 7 (802.11be) Triple band 2*2 + Bluetooth® 5.4 Wireless Card",
        },
        { label: "Storage", value: "1TB PCIe® 4.0 NVMe™ M.2 SSD" },
        { label: "Battery", value: "4-cell Li-ion, 90WHrs, 4S1P" },
        {
          label: "Keyboard",
          value: "Backlit Chiclet Keyboard 1-Zone RGB with Touchpad",
        },
        { label: "Device Lighting", value: "Slash Lighting" },
        { label: "Weight", value: "1.95 Kg (4.30 lbs)" },
        {
          label: "Dimensions",
          value:
            '35.4 x 24.6 x 1.49 ~ 1.74 cm (13.94" x 9.69" x 0.59" ~ 0.69")',
        },
        {
          label: "Audio",
          value:
            "Smart Amp Technology — Dolby Atmos — AI noise-canceling — Hi-Res certification — 4-speaker (dual-force woofer) system with 2 Tweeters",
        },
        {
          label: "Warranty",
          value: "2 Years Warranty & Genuine Windows 11 Home",
        },
      ],
      vatInclusive: true,
    },
  };

  return x[slug as keyof typeof x];
};

export { getProductData };
