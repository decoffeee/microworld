import type {
  AdminShellNavItem,
  AdminShellNavSection,
} from "./AdminShell.types.js";

/**
 * Reduces a path to the part that identifies a route: no query, no hash, no
 * trailing slash. `/` is preserved.
 *
 * `usePathname()` never supplies a query or hash, but the shell takes a plain
 * string and cannot enforce where it came from. Stripping them here means a
 * caller passing `location.pathname + location.search` gets a lit nav item
 * rather than a silent mismatch.
 */
function normalizePath(path: string): string {
  const routePart = path.split(/[?#]/, 1)[0] ?? "";
  if (routePart.length > 1 && routePart.endsWith("/")) {
    return routePart.slice(0, -1);
  }
  return routePart;
}

/**
 * Whether `href` is the current path.
 *
 * Prefix matching by default, so a list route stays lit on its detail pages
 * (`/users` on `/users/42`). The boundary check on the next character is what
 * stops `/user` from matching `/users`. `"/"` is always exact — every path is
 * prefixed by it, so a prefix match there would light the root item forever.
 */
export function isHrefActive(
  href: string,
  pathname: string,
  matchExact = false,
): boolean {
  const target = normalizePath(href);
  const current = normalizePath(pathname);
  // An empty href addresses nothing. Without this it would normalize to `""`
  // and the boundary check below would degrade to `startsWith("/")` — true for
  // every route, lighting the item permanently.
  if (target === "") return false;
  if (current === target) return true;
  if (matchExact || target === "/") return false;
  return current.startsWith(`${target}/`);
}

/**
 * Whether an item is the current one — either by its own `href`, or because a
 * descendant is active, which is what keeps a collapsed parent group lit.
 */
export function isNavItemActive(
  item: AdminShellNavItem,
  pathname: string,
): boolean {
  if (item.disabled) return false;
  if (item.href && isHrefActive(item.href, pathname, item.matchExact)) {
    return true;
  }
  return (item.items ?? []).some((child) => isNavItemActive(child, pathname));
}

/**
 * The item that owns the current path — the deepest active leaf, so
 * `aria-current="page"` lands on one element rather than on a parent and its
 * child both. Returns `undefined` when nothing matches.
 */
export function findActiveNavItem(
  sections: AdminShellNavSection[],
  pathname: string,
): AdminShellNavItem | undefined {
  let best: AdminShellNavItem | undefined;
  let bestLength = -1;
  let bestIsLeaf = false;

  for (const item of flattenNavItems(sections)) {
    if (item.disabled || !item.href) continue;
    if (!isHrefActive(item.href, pathname, item.matchExact)) continue;

    const length = normalizePath(item.href).length;
    const isLeaf = !item.items?.length;

    // Longest match wins, and a leaf beats a group at equal length. A group
    // sharing its child's href would otherwise take `aria-current="page"` —
    // and a group renders as an expander, so the claim would land on the
    // control that expands rather than the link that navigates.
    const better =
      length > bestLength || (length === bestLength && isLeaf && !bestIsLeaf);

    if (better) {
      best = item;
      bestLength = length;
      bestIsLeaf = isLeaf;
    }
  }

  return best;
}

/** Every item in the tree, parents before their children. */
export function flattenNavItems(
  sections: AdminShellNavSection[],
): AdminShellNavItem[] {
  const out: AdminShellNavItem[] = [];

  const walk = (items: AdminShellNavItem[]) => {
    for (const item of items) {
      out.push(item);
      if (item.items?.length) walk(item.items);
    }
  };

  for (const section of sections) {
    walk(section.items);
  }

  return out;
}

/**
 * Group keys that should start open — those with an active descendant, so a
 * deep link lands with the operator's location already visible rather than
 * folded away.
 */
export function getDefaultExpandedKeys(
  sections: AdminShellNavSection[],
  pathname: string,
): string[] {
  return flattenNavItems(sections)
    .filter(
      (item) =>
        item.items?.length &&
        item.items.some((child) => isNavItemActive(child, pathname)),
    )
    .map((item) => item.key);
}

/** Initials for the avatar fallback: first letters of the first and last word. */
export function getUserInitials(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return "";
  if (words.length === 1) return words[0]!.slice(0, 2).toUpperCase();
  return `${words[0]![0]}${words[words.length - 1]![0]}`.toUpperCase();
}
