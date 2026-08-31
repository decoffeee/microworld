"use client";

import {
  Button,
  Group,
  Loader,
  Stack,
  Switch,
  Text,
  TextInput,
} from "@peppermint/ui";
import { MagnifyingGlassIcon } from "@phosphor-icons/react/dist/csr/MagnifyingGlass";

import { tokens } from "@/config/design";
import { activeFilterCount } from "../../directory.filters";
import type { DirectoryToolbarProps } from "../../Directory.types";

/**
 * Search and the filters worth surfacing.
 *
 * Search leads because it is what people actually use; skill and language sit
 * beside it because "who here speaks X" and "who can do Y" are the two
 * questions a staff directory exists to answer, and both feed straight from the
 * skills and languages sections of a profile.
 *
 * The note about what search covers is not decoration — `q` spans work contacts
 * but never personal ones, and never emergency contacts, so someone searching
 * for a mobile number needs to know why they aren't finding it.
 */
export function DirectoryToolbar({
  filters,
  onChange,
  onClear,
  isFetching,
  total,
}: DirectoryToolbarProps) {
  const count = activeFilterCount(filters);

  return (
    <Stack gap="sm">
      <Group gap="sm" align="flex-end" wrap="wrap">
        <TextInput
          label="Search"
          placeholder="Name, employee code, skill, qualification…"
          leftSection={<MagnifyingGlassIcon size={15} aria-hidden />}
          rightSection={isFetching ? <Loader size={14} /> : null}
          value={filters.q}
          onChange={(event) => onChange({ q: event.currentTarget.value })}
          style={{ flex: "1 1 260px" }}
        />
        <TextInput
          label="Skill"
          placeholder="Legal drafting"
          value={filters.skill}
          onChange={(event) => onChange({ skill: event.currentTarget.value })}
          style={{ flex: "0 1 180px" }}
        />
        <TextInput
          label="Language"
          placeholder="Nepali"
          value={filters.language}
          onChange={(event) =>
            onChange({ language: event.currentTarget.value })
          }
          style={{ flex: "0 1 160px" }}
        />
      </Group>

      <Group justify="space-between" align="center" wrap="wrap" gap="sm">
        <Group gap="md">
          <Switch
            size="xs"
            color="brand"
            label="Only people with a photo"
            checked={filters.hasPhoto}
            onChange={(event) =>
              onChange({ hasPhoto: event.currentTarget.checked })
            }
          />
          {count > 0 ? (
            <Button
              variant="subtle"
              size="compact-xs"
              color="gray"
              onClick={onClear}
            >
              Clear {count} filter{count === 1 ? "" : "s"}
            </Button>
          ) : null}
        </Group>

        {total !== null ? (
          <Text size="xs" c={tokens.muted}>
            {total} {total === 1 ? "person" : "people"}
          </Text>
        ) : null}
      </Group>

      <Text size="xs" c="dimmed">
        Search covers names, employee codes, work contacts, skills and
        qualifications. Personal phone numbers, personal email and emergency
        contacts are never searched and never shown here.
      </Text>
    </Stack>
  );
}
