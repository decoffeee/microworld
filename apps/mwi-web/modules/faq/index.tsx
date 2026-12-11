import type { Metadata } from "next";

import { Hydrate } from "@/components/Hydrate";
import { getRequestQueryClient } from "@/lib/serverQueryClient";
import { prefetchFaq } from "@/modules/content/content.prefetch";

import { FaqView } from "./FaqView";

const DESCRIPTION =
  "Answers about orders, delivery, warranty, returns and visiting the " +
  "microworld store.";

export const metadata: Metadata = {
  title: "FAQ",
  description: DESCRIPTION,
  alternates: { canonical: "/faq" },
  openGraph: { title: "FAQ", description: DESCRIPTION, url: "/faq" },
};

/** The FAQ, server-rendered with every published answer. */
export async function ModuleFaq() {
  await prefetchFaq(await getRequestQueryClient());

  return (
    <Hydrate>
      <FaqView />
    </Hydrate>
  );
}
