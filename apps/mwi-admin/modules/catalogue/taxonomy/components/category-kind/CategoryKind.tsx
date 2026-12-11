"use client";

import { Badge } from "@peppermint/ui";
import { CubeIcon, FolderIcon } from "@peppermint/ui/icons";

import { isLeaf } from "../../taxonomy.utils";
import type { CategoryKindProps } from "./CategoryKind.types";

/**
 * Whether a category can hold products. This is the most important fact on
 * every card (AI.md, risk 1).
 *
 * A **leaf** shows its bound type as a filled badge with a cube, for example
 * *"holds Laptop"*. A **folder** shows an outlined badge with a folder and the
 * word *"folder"*. That is two glyphs, two words and two weights, never colour
 * alone: the palette has no job called "category kind".
 */
export function CategoryKind({
  node,
  productTypes,
  size = "sm",
}: CategoryKindProps) {
  if (isLeaf(node)) {
    const type = productTypes.find((entry) => entry.id === node.product_type);
    return (
      <Badge
        color="ink"
        leftSection={<CubeIcon aria-hidden size={11} />}
        size={size}
        tt="none"
        variant="light"
      >
        holds {type?.name ?? "a type"}
      </Badge>
    );
  }

  return (
    <Badge
      color="gray"
      leftSection={<FolderIcon aria-hidden size={11} />}
      size={size}
      tt="none"
      variant="outline"
    >
      folder
    </Badge>
  );
}
