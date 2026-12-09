import type { FaqGroup, FaqItem } from "./content.types";

/**
 * Groups FAQ items by `topic` in the order topics first appear, keeping the
 * API's order inside each group. Topics compare as exact text (`Delivery` and
 * `delivery` are two groups, as the contract says). Items with no topic come
 * last, as one group with `topic: ""`.
 */
export function groupFaqByTopic(items: FaqItem[]): FaqGroup[] {
  const groups = new Map<string, FaqItem[]>();
  const untopiced: FaqItem[] = [];

  for (const item of items) {
    if (item.topic === "") {
      untopiced.push(item);
      continue;
    }
    groups.set(item.topic, [...(groups.get(item.topic) ?? []), item]);
  }

  const ordered = [...groups].map(([topic, grouped]) => ({
    topic,
    items: grouped,
  }));
  return untopiced.length > 0
    ? [...ordered, { topic: "", items: untopiced }]
    : ordered;
}
