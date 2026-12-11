import type { Metadata } from "next";
import {
  Doto,
  Geist_Mono,
  Noto_Sans_Devanagari,
  Stack_Sans_Text,
} from "next/font/google";

import { DEFAULT_COLOR_SCHEME } from "@/config/theme/colorScheme";

import { AppProviders } from "./components/app-providers";
import { ColorSchemeInit } from "./components/color-scheme-init";
import type { LayoutRootProps } from "./root-layout.types";

// The bit language's tokens, on `:root` for the whole document. Imported here
// and nowhere else: a token sheet loaded per module would define the same
// custom properties several times over, and a portal rendering outside a
// module's subtree would resolve none of them.
import "@/config/theme/bit.css";

export const metadata: Metadata = {
  title: "Microworld",
  description: "Microworld staff console",
};

/**
 * The app's main face — body and headings (`theme.mantine.ts` reads it as
 * `--font-stack-sans-text`). A variable font, so the whole 200–700 range comes
 * in one file and no `weight` list is needed.
 */
const stackSansText = Stack_Sans_Text({
  subsets: ["latin"],
  variable: "--font-stack-sans-text",
  display: "swap",
});

/**
 * The voices the app speaks in besides the body face.
 *
 * Doto is the dot-matrix face every figure on the board is set in; Geist Mono
 * carries labels and eyebrows. Neither replaces the app's body font — they are
 * exposed as CSS variables and reached for by the module's stylesheet, so no
 * other page changes its type by their being here.
 *
 * `next/font/google` self-hosts them: the files are fetched once at build time
 * and served from this origin, so the browser never calls Google. That does
 * mean a build needs network access the first time; the download is cached
 * after that. Both are variable fonts, so no `weight` list is needed.
 */
const doto = Doto({
  subsets: ["latin"],
  variable: "--font-doto",
  display: "swap",
});

const geistMono = Geist_Mono({
  subsets: ["latin"],
  variable: "--font-mono",
  display: "swap",
});

/**
 * The Devanagari companion face.
 *
 * Product names, addresses and staff notes here routinely mix Devanagari,
 * romanised Nepali and English — the store is in Nepal — and neither Doto nor
 * Geist Mono carries Devanagari. Noto Sans Devanagari trails
 * the body stack (`theme.mantine.ts`) and the mono stack (`bit.css`) as
 * `--font-devanagari`, so Nepali glyphs fall through to a face matched on
 * weight rather than to whatever the OS picks. Digits in chrome stay Western,
 * so the dot-matrix figure face does not take it. Only the weights the body
 * uses are loaded — 400, 500, 600 — the same three the type scale allows.
 */
const notoDevanagari = Noto_Sans_Devanagari({
  subsets: ["devanagari", "latin"],
  weight: ["400", "500", "600"],
  variable: "--font-devanagari",
  display: "swap",
});

/**
 * The app's root layout — the `<html>` document itself.
 *
 * Stays a Server Component. `AppProviders` carries the `"use client"` boundary,
 * so only the provider tree is client-rendered and page content below it can
 * still be server-rendered.
 *
 * The colour-scheme script must render here, in `<head>`. It runs before React
 * hydrates and applies the stored colour scheme; without it the page paints
 * light and then swaps, which every dark-mode user sees as a flash.
 *
 * It is **`ColorSchemeInit`**, not Mantine's `<ColorSchemeScript />`, and the
 * difference is only that ours is a Server Component. Mantine marks its own
 * `"use client"`, which made React warn about a script tag on every Fast
 * Refresh. See that component for the whole reasoning.
 *
 * The two `<html>` attributes are Mantine's `mantineHtmlProps`, written out
 * literally. That export is plain data rather than a component, so importing it
 * from a `"use client"` package into this Server Component would yield a
 * client-reference proxy instead of the object.
 *
 * The font variables go on `<html>` so a portal (a modal, a notification) that
 * renders outside `<body>`'s React tree still resolves them.
 */
export function LayoutRoot({ children }: LayoutRootProps) {
  return (
    <html
      className={`${stackSansText.variable} ${doto.variable} ${geistMono.variable} ${notoDevanagari.variable}`}
      lang="en"
      suppressHydrationWarning
      data-mantine-color-scheme={DEFAULT_COLOR_SCHEME}
    >
      <head>
        <ColorSchemeInit />
      </head>
      <body>
        <AppProviders>{children}</AppProviders>
      </body>
    </html>
  );
}

export default LayoutRoot;
