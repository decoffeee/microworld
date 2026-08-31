"use client";

import { Group, Paper, Stack, Text, UnstyledButton } from "@peppermint/ui";

import { ProfileAvatar, StatusPill } from "@/components";
import { tokens } from "@/config/design";
import { resolveDirectoryName } from "@/lib/profiles";
import type { DirectoryCardProps } from "../../Directory.types";

/**
 * One colleague, as the directory shows them.
 *
 * Renders only what `EmployeeProfileDirectory` actually carries — the shape is
 * deliberately narrower than the profile and can never include the confidential
 * biography, personal contacts or emergency contacts, so there is nothing here
 * to accidentally leak.
 */
export function DirectoryCard({ person, onOpen }: DirectoryCardProps) {
  const name = resolveDirectoryName(person);
  const position = person.current_position;
  const unit = person.current_unit;
  const skills = person.skills.slice(0, 3);

  return (
    <UnstyledButton
      onClick={() => onOpen(person.id)}
      style={{ display: "block", width: "100%" }}
      aria-label={`Open ${name}'s directory card`}
    >
      <Paper withBorder radius="md" p="md" h="100%">
        <Stack gap="sm">
          <Group gap="sm" wrap="nowrap">
            <ProfileAvatar
              profileId={person.id}
              photoId={person.current_photo?.id ?? null}
              name={name}
              size={44}
            />
            <Stack gap={2} style={{ minWidth: 0 }}>
              <Text fw={600} size="sm" truncate>
                {name || "Unnamed"}
              </Text>
              <Text size="xs" c="dimmed" truncate>
                {position?.position_title_en ||
                  position?.position_title_np ||
                  "No position recorded"}
              </Text>
              {unit ? (
                <Text size="xs" c={tokens.muted} truncate>
                  {unit.unit_name_en || unit.unit_name_np}
                </Text>
              ) : null}
            </Stack>
          </Group>

          {skills.length > 0 ? (
            <Group gap={5} wrap="wrap">
              {skills.map((skill) => (
                <StatusPill key={skill.skill_name}>
                  {skill.skill_name}
                </StatusPill>
              ))}
            </Group>
          ) : null}
        </Stack>
      </Paper>
    </UnstyledButton>
  );
}
