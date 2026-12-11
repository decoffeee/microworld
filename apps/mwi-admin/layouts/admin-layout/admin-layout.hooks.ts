"use client";

import { createElement, useMemo } from "react";
import type { AdminShellBreadcrumb } from "@peppermint/admin";
import { HouseIcon } from "@peppermint/ui/icons";

import { ADMIN_NAVIGATION } from "./admin-layout.navigation";

/**
 * The trail for the current route.
 *
 * Derived from the nav config rather than from the path, so a crumb carries the
 * label the operator already read in the sidebar instead of a de-slugged URL
 * segment.
 *
 * A nav row owns its whole subtree: `/catalogue/products` matches
 * `/catalogue/products/new` and `/catalogue/products/<id>` too, and the longest
 * matching row wins, so a future `/catalogue/products/archive` row would take
 * those routes back off `/catalogue/products`. Exact match alone would leave
 * every page under a section with no trail at all — which is precisely where a
 * reader most needs one. The root is the exception and matches only itself; it
 * is the prefix of everything.
 *
 * The record's own name is not in the trail. A crumb reading the product's name
 * would be a second copy of the page's own heading, and the trail's job is the
 * way back, not the title.
 *
 * Home is the root crumb, and on the root itself the trail would be one item
 * deep — a trail of one is not a trail. There the signed-in address takes the
 * second slot instead: on the landing page the useful "where am I" is *whose
 * session this is*, which otherwise only shows in the navbar's user block. It
 * appends only at the root; on any deeper page the route has real crumbs of its
 * own and the address would be noise between them.
 *
 * The house is the only glyph in the trail. It marks the one crumb that is a
 * place rather than a label — everything after it, the address included, is
 * read as text.
 */
export function useAdminBreadcrumbs(
  pathname: string,
  email?: string,
): AdminShellBreadcrumb[] {
  return useMemo(() => {
    const root: AdminShellBreadcrumb = {
      key: "root",
      label: "Home",
      icon: createElement(HouseIcon, { size: 12 }),
      href: "/",
    };

    const match = findNavMatch(pathname);

    // The page *is* the root — the address, not the same word twice.
    if (!match || match.page.href === root.href) {
      return email ? [root, { key: "account", label: email }] : [root];
    }

    const { section, page } = match;
    return [
      root,
      ...(section.label ? [{ key: section.key, label: section.label }] : []),
      { key: page.key, label: page.label },
    ];
  }, [pathname, email]);
}

type NavSection = (typeof ADMIN_NAVIGATION)[number];
type NavItem = NavSection["items"][number];

/** The deepest nav row that owns this path, with the section it sits in. */
function findNavMatch(
  pathname: string,
): { section: NavSection; page: NavItem } | null {
  let best: { section: NavSection; page: NavItem } | null = null;

  for (const section of ADMIN_NAVIGATION) {
    for (const page of section.items) {
      // A row with no `href` is a group header, not a place.
      if (!page.href || !owns(page.href, pathname)) continue;
      if (!best || page.href.length > (best.page.href?.length ?? 0)) {
        best = { section, page };
      }
    }
  }

  return best;
}

/** `/catalogue/products` owns `/catalogue/products/new`; `/` owns only itself. */
function owns(href: string, pathname: string): boolean {
  if (href === pathname) return true;
  if (href === "/") return false;
  return pathname.startsWith(`${href}/`);
}
