import { createElement } from "react";
import type { AdminShellNavSection } from "@peppermint/admin";
import { HouseIcon } from "@peppermint/ui/icons";

/** One size for every nav icon, so no row's glyph reads heavier than another's. */
const ICON_SIZE = 16;

/**
 * The admin navigation.
 *
 * One row today. It is a section with no `label`, because a heading over a
 * single item names a group that does not exist yet — the first block is the
 * things you reach for constantly, and those need no heading to find.
 *
 * `matchExact` on Home: it owns `/`, and prefix matching would leave it lit on
 * every route beneath it.
 *
 * `createElement` rather than JSX so this stays a `.ts` file: it is data, and
 * only the icon makes it look otherwise.
 */
export const ADMIN_NAVIGATION: AdminShellNavSection[] = [
  {
    key: "main",
    items: [
      {
        key: "home",
        label: "Home",
        href: "/",
        icon: createElement(HouseIcon, { size: ICON_SIZE }),
        matchExact: true,
      },
    ],
  },
];
