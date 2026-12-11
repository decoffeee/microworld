import { Hydrate } from "@/components/Hydrate";
import { getRequestQueryClient } from "@/lib/serverQueryClient";

import { prefetchHome } from "./api/home.prefetch";
import { HomeView } from "./HomeView";

/**
 * The home page, server-rendered with every section's data: hero, featured
 * collections, the deals strip, the popular rail and the Browse tabs. The site
 * metadata's default title and description are the home page's own.
 */
export async function ModuleHome() {
  await prefetchHome(await getRequestQueryClient());

  return (
    <Hydrate>
      <HomeView />
    </Hydrate>
  );
}
