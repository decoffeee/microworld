"use client";

import { useRouter } from "next/navigation";
import {
  Box,
  Button,
  Center,
  Group,
  Loader,
  ModalPaper,
  ModuleHeader,
  Paper,
  Stack,
  Text,
  Title,
  useQuery,
} from "@peppermint/ui";
import { ArrowLeftIcon } from "@phosphor-icons/react/dist/csr/ArrowLeft";

import { ProfileAvatar, StatusPill } from "@/components";
import { tokens } from "@/config/design";
import { useOrgContext } from "@/lib/orgContext";
import {
  PROFICIENCY_LEVEL_LABEL,
  getDirectoryProfile,
  isProfileNotFound,
  isProfilesPermissionDenied,
  profileKeys,
  resolveDirectoryName,
} from "@/lib/profiles";
import type { DirectoryDetailProps } from "../../Directory.types";

/**
 * One colleague's directory card.
 *
 * A `404` here means the profile is hidden from the directory or outside the
 * viewer's scope — the backend refuses to say which, deliberately — so it reads
 * as "not in the directory" rather than as an error worth retrying.
 */
export function DirectoryDetail({ profileId }: DirectoryDetailProps) {
  const router = useRouter();
  const org = useOrgContext();
  const organizationId = org.organizationId;

  const query = useQuery({
    queryKey: profileKeys.directoryDetail(profileId, organizationId ?? ""),
    queryFn: () => getDirectoryProfile(profileId, organizationId as string),
    enabled: Boolean(organizationId) && !org.needsSelection,
    retry: false,
  });

  const shell = (children: React.ReactNode) => (
    <Box p="md">
      <ModalPaper>
        <ModuleHeader
          breadcrumbItems={[
            { label: "Directory", href: "/directory" },
            { label: "Card", href: `/directory/${profileId}` },
          ]}
          right={
            <Button
              variant="subtle"
              size="compact-xs"
              color="gray"
              leftSection={<ArrowLeftIcon size={13} aria-hidden />}
              onClick={() => router.push("/directory")}
            >
              Back to directory
            </Button>
          }
        />
        <Box p="md">{children}</Box>
      </ModalPaper>
    </Box>
  );

  if (org.isLoading || query.isLoading) {
    return shell(
      <Center py="xl">
        <Loader size="sm" color="brand" />
      </Center>,
    );
  }

  if (query.isError && isProfilesPermissionDenied(query.error)) {
    return shell(
      <Stack align="center" gap="sm" py="xl" maw={380} mx="auto">
        <Text fw={600}>You can&apos;t view directory cards</Text>
        <Text size="sm" c="dimmed" ta="center">
          Your account needs permission to read the staff directory. An
          administrator can grant it.
        </Text>
      </Stack>,
    );
  }

  if (query.isError && isProfileNotFound(query.error)) {
    return shell(
      <Stack align="center" gap="sm" py="xl" maw={380} mx="auto">
        <Text fw={600}>Not in the directory</Text>
        <Text size="sm" c="dimmed" ta="center">
          This person isn&apos;t listed in your organization&apos;s directory —
          either they haven&apos;t been added to it, or they&apos;re outside
          what you can see.
        </Text>
        <Button
          variant="light"
          color="brand"
          mt="xs"
          onClick={() => router.push("/directory")}
        >
          Back to directory
        </Button>
      </Stack>,
    );
  }

  if (query.isError || !query.data) {
    return shell(
      <Stack align="center" gap="sm" py="xl">
        <Text fw={600}>Couldn&apos;t load this card</Text>
        <Button
          variant="light"
          color="brand"
          mt="xs"
          onClick={() => void query.refetch()}
        >
          Try again
        </Button>
      </Stack>,
    );
  }

  const person = query.data;
  const name = resolveDirectoryName(person);
  const nativeName = person.primary_name?.native_script_full_name;

  return shell(
    <Stack gap="lg" maw={640}>
      <Group gap="lg" align="flex-start" wrap="nowrap">
        <ProfileAvatar
          profileId={person.id}
          photoId={person.current_photo?.id ?? null}
          name={name}
          size={88}
        />
        <Stack gap={4} style={{ minWidth: 0 }}>
          <Title order={1} fz="xl">
            {name || "Unnamed"}
          </Title>
          {nativeName && nativeName !== name ? (
            <Text size="sm" c="dimmed">
              {nativeName}
            </Text>
          ) : null}
          {person.current_position ? (
            <Text size="sm">
              {person.current_position.position_title_en ||
                person.current_position.position_title_np}
            </Text>
          ) : null}
          {person.current_unit ? (
            <Text size="sm" c="dimmed">
              {person.current_unit.unit_name_en ||
                person.current_unit.unit_name_np}
            </Text>
          ) : null}
        </Stack>
      </Group>

      {person.biography_summary ? (
        <Paper withBorder radius="md" p="md">
          <Text size="sm">{person.biography_summary}</Text>
        </Paper>
      ) : null}

      {person.skills.length > 0 ? (
        <Stack gap="xs">
          <Text fw={600} size="sm">
            Skills
          </Text>
          <Group gap={6} wrap="wrap">
            {person.skills.map((skill) => (
              <StatusPill key={skill.skill_name}>
                {skill.skill_name}
                {skill.proficiency_level
                  ? ` · ${PROFICIENCY_LEVEL_LABEL[skill.proficiency_level]}`
                  : ""}
              </StatusPill>
            ))}
          </Group>
        </Stack>
      ) : null}

      {person.languages.length > 0 ? (
        <Stack gap="xs">
          <Text fw={600} size="sm">
            Languages
          </Text>
          <Group gap={6} wrap="wrap">
            {person.languages.map((language) => (
              <StatusPill key={language.language_name}>
                {language.language_name}
                {language.is_native ? " · first language" : ""}
              </StatusPill>
            ))}
          </Group>
        </Stack>
      ) : null}

      <Text size="xs" c={tokens.muted}>
        Directory cards show only what someone has chosen to publish. Personal
        contacts and emergency contacts are never included.
      </Text>
    </Stack>,
  );
}
