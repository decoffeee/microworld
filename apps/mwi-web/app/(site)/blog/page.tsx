import { Suspense } from "react";
import { ModuleBlog } from "@/modules/blog";

/**
 * `ModuleBlog` reads `?page=`, which needs a boundary for this route to stay
 * prerendered.
 */
export default function BlogPage() {
  return (
    <Suspense>
      <ModuleBlog />
    </Suspense>
  );
}
