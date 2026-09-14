import { Suspense } from "react";
import { ModuleExplore } from "@/modules/explore";

/**
 * `ModuleExplore` reads the search params the nav menus link with, which needs
 * a boundary for this route to stay prerendered.
 */
export default function ExplorePage() {
  return (
    <Suspense>
      <ModuleExplore />
    </Suspense>
  );
}
