"use client";

import { SimpleGrid } from "@peppermint/ui";

import { DirectoryCard } from "../DirectoryCard";
import type { DirectoryGridProps } from "../../Directory.types";

/** The result set. Empty and no-result states are the page's job, not this. */
export function DirectoryGrid({ people, onOpen }: DirectoryGridProps) {
  return (
    <SimpleGrid cols={{ base: 1, sm: 2, lg: 3 }} spacing="md">
      {people.map((person) => (
        <DirectoryCard key={person.id} person={person} onOpen={onOpen} />
      ))}
    </SimpleGrid>
  );
}
