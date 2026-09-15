import {
  COLOR_SCHEME_STORAGE_KEY,
  DEFAULT_COLOR_SCHEME,
} from "@/config/theme/colorScheme";

/**
 * Applies the stored colour scheme before the first paint.
 *
 * ## Why this exists instead of Mantine's `<ColorSchemeScript />`
 *
 * Mantine's component does the same job, and it works — but Mantine marks it
 * `"use client"` in its own source (`@mantine/core@9.5.1`). A client component
 * that renders an inline `<script>` makes React warn, every time Fast Refresh
 * re-renders the tree in development:
 *
 * > *Encountered a script tag while rendering React component. Scripts inside
 * > React components are never executed when rendering on the client.*
 *
 * React is right about the general case and wrong about this one — the script
 * is served in the initial HTML and the browser runs it there — but the warning
 * fires on every edit, and a console that cries wolf is a console nobody reads.
 *
 * This is a **Server Component**, so its `<script>` is written into the HTML on
 * the server and never takes part in a client re-render. Same script, same
 * place, no warning.
 *
 * ## What it costs
 *
 * A copy of six lines of Mantine's logic. The storage key is the part that can
 * drift, so it is named in `config/theme/colorScheme.ts` with the failure mode
 * written down: if Mantine changes its default key, the flash comes back and
 * that constant is where to look. The attribute name
 * (`data-mantine-color-scheme`) is Mantine's public contract — it is what every
 * `.module.css` in this app targets for dark mode — so it is not at risk.
 *
 * `dangerouslySetInnerHTML` is the only way to put script text in the document
 * from React, and the content is entirely our own: two compile-time constants
 * interpolated into a fixed string, with nothing from a request, a user or the
 * network anywhere near it.
 */
export function ColorSchemeInit() {
  return (
    <script
      dangerouslySetInnerHTML={{ __html: COLOR_SCHEME_SCRIPT }}
      // Mantine's own marker, kept so the two are interchangeable and a reader
      // grepping for it finds this.
      data-mantine-script="true"
    />
  );
}

/**
 * Mantine's `getScript`, inlined.
 *
 * `auto` is resolved here rather than left to CSS, because the attribute this
 * sets is what the app's stylesheets branch on — `light-dark()` is not usable
 * in a `.module.css` here (the build lowers it away), so every dark rule in
 * the app is written against `[data-mantine-color-scheme="dark"]` and needs a
 * concrete value, not `auto`.
 *
 * Wrapped in `try`/`catch` because `localStorage` throws outright in a private
 * window with site data blocked, and a colour scheme is not worth a blank page.
 */
const COLOR_SCHEME_SCRIPT = `try {
  var stored = window.localStorage.getItem("${COLOR_SCHEME_STORAGE_KEY}");
  var scheme = stored === "light" || stored === "dark" || stored === "auto" ? stored : "${DEFAULT_COLOR_SCHEME}";
  var computed = scheme !== "auto" ? scheme : window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  document.documentElement.setAttribute("data-mantine-color-scheme", computed);
} catch (e) {}`;
