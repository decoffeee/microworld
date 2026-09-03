"use client";

import { useState } from "react";
import { useFormInstance } from "@peppermint/admin";
import { MultiSelect, useDebouncedValue } from "@peppermint/ui";

import { ENTITY_SEARCH_MIN } from "../../watches.constants";
import { useEntitySearch } from "../../watches.hooks";
import type { EntityRef, WatchFormValues } from "../../watches.types";
import type { EntityPickerProps } from "./EntityPicker.types";

const DEBOUNCE_MS = 250;

/**
 * The entities a watch is *about*.
 *
 * A watch's query matches strings; an entity is a thing in the world. The
 * distinction is what makes sentiment mean anything: an item that says the
 * supplier failed and the grocer handled it well is positive toward one entity
 * and negative toward the other, and a score for "the whole item" averages the
 * two into nothing. Naming the entities here is what lets the score be *toward*
 * something.
 *
 * Options are the watch's own entities plus whatever the lookup returns, deduped
 * by id — so a chosen entity keeps its name on the screen even before a search
 * has run, and choosing a second one does not blank the first.
 *
 * The lookup is silent under two characters: every entity matches one letter, so
 * a one-letter request is a full scan that answers nothing.
 */
export function EntityPicker({ known = [] }: EntityPickerProps) {
  const { form } = useFormInstance<WatchFormValues>();
  const [term, setTerm] = useState("");
  const [debounced] = useDebouncedValue(term, DEBOUNCE_MS);
  const { data: results = [], isFetching } = useEntitySearch(debounced);

  const options = toOptions([...known, ...results]);

  return (
    <MultiSelect
      clearable
      data={options}
      description="Sentiment is scored toward these, not toward the whole item."
      label="Entities"
      nothingFoundMessage={
        debounced.trim().length < ENTITY_SEARCH_MIN
          ? "Type two letters to search."
          : isFetching
            ? "Searching…"
            : "No entity by that name."
      }
      placeholder={
        form.values.entityIds.length > 0 ? undefined : "Northwind Foods"
      }
      searchable
      searchValue={term}
      onSearchChange={setTerm}
      {...form.getInputProps("entityIds")}
    />
  );
}

/** Deduped by id, first occurrence wins — the watch's own entities lead. */
function toOptions(entities: EntityRef[]) {
  const seen = new Set<string>();
  const options: { value: string; label: string }[] = [];

  for (const entity of entities) {
    if (seen.has(entity.id)) continue;
    seen.add(entity.id);
    // The kind is on the label because two entities can share a name — a
    // product and the company that makes it, most often.
    options.push({
      value: entity.id,
      label: `${entity.name} · ${entity.kind}`,
    });
  }

  return options;
}
