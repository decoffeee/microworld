"use client";

import {
  Box,
  Button,
  Center,
  Grid,
  Group,
  Loader,
  ManageHeader,
  ModalPaper,
  ModuleHeader,
  Stack,
  Text,
} from "@peppermint/ui";

import { OrgContextPicker } from "@/components";
import { useOrgContext } from "@/lib/orgContext";
import { useProfile, useSection } from "./Profile.hooks";
import {
  SECTION_BY_SEGMENT,
  SECTION_GROUPS,
  type SectionGroup,
} from "./profile.sections";
import type { SectionRecord } from "./profileView";
import {
  BiographyPanel,
  CompletionCard,
  HistoryTab,
  ProfileHeader,
  SectionList,
} from "./components";
import type { SectionSegment } from "@/lib/profiles";
import type { EmployeeProfileSelf } from "@/lib/profiles";

/**
 * Reads the eight sections the profile payload already embeds, so the page does
 * not spend eight round trips re-fetching what it was just given.
 */
function embeddedRowsFor(
  profile: EmployeeProfileSelf | null,
  segment: SectionSegment,
): SectionRecord[] | undefined {
  if (!profile) return undefined;
  switch (segment) {
    case "education":
      return profile.education;
    case "certifications":
      return profile.certifications;
    case "skills":
      return profile.skills;
    case "languages":
      return profile.languages;
    case "training":
      return profile.training;
    case "career-history":
      return profile.career_history;
    case "awards":
      return profile.awards;
    case "professional-memberships":
      return profile.professional_memberships;
    case "publications":
      return profile.publications;
    default:
      return undefined;
  }
}

/** One section, wired to its data. Split out so hooks stay one-per-component. */
function Section({
  segment,
  profile,
  organizationId,
  readOnly,
}: {
  segment: SectionSegment;
  profile: EmployeeProfileSelf;
  organizationId: string | null;
  readOnly: boolean;
}) {
  const data = useSection(
    segment,
    profile.id,
    organizationId,
    embeddedRowsFor(profile, segment),
  );
  return (
    <SectionList
      data={data}
      profileId={profile.id}
      organizationId={organizationId}
      readOnly={readOnly}
    />
  );
}

function SectionGroupBlock({
  group,
  profile,
  organizationId,
  readOnly,
}: {
  group: SectionGroup;
  profile: EmployeeProfileSelf;
  organizationId: string | null;
  readOnly: boolean;
}) {
  return (
    <Stack gap="sm">
      <Stack gap={2}>
        <Text fw={700} size="sm">
          {group.title}
        </Text>
        {group.note ? (
          <Text size="xs" c="dimmed">
            {group.note}
          </Text>
        ) : null}
      </Stack>
      {group.segments
        .filter((segment) => SECTION_BY_SEGMENT.has(segment))
        .map((segment) => (
          <Section
            key={segment}
            segment={segment}
            profile={profile}
            organizationId={organizationId}
            readOnly={readOnly}
          />
        ))}
    </Stack>
  );
}

/**
 * My Profile — what the organization officially holds about you, and how much
 * of it has been checked.
 *
 * A Detail page: the header anchors identity, the rail carries the standing
 * facts (how complete it is, what you can always edit, what has changed), and
 * the work column carries the records themselves grouped by what they are for.
 */
export function ModuleProfile() {
  const org = useOrgContext();
  const state = useProfile();

  if (state.isLoading) {
    return (
      <Center h="60vh">
        <Loader size="sm" color="brand" />
      </Center>
    );
  }

  const shell = (children: React.ReactNode) => (
    <Box p="md">
      <ModalPaper>
        <ModuleHeader
          breadcrumbItems={[{ label: "Your profile", href: "/profile" }]}
          right={
            org.contexts.length > 1 ? (
              <OrgContextPicker
                contexts={org.contexts}
                active={org.active}
                onSelect={org.setActive}
              />
            ) : undefined
          }
        />
        <Box p="md">{children}</Box>
      </ModalPaper>
    </Box>
  );

  if (state.needsOrganization) {
    return shell(
      <OrgContextPicker
        contexts={org.contexts}
        active={org.active}
        onSelect={org.setActive}
        variant="blocking"
        description="You have a profile in more than one organization. Pick which one to view."
      />,
    );
  }

  if (state.hasNoProfile) {
    return shell(
      <Stack align="center" gap="sm" py="xl" maw={420} mx="auto">
        <Text fw={600}>Your profile hasn&apos;t been set up yet</Text>
        <Text size="sm" c="dimmed" ta="center">
          Someone in HR needs to create your employee record before there is
          anything here to fill in. Ask them to set it up, then check again.
        </Text>
        <Button variant="light" color="brand" onClick={state.refetch} mt="xs">
          Check again
        </Button>
      </Stack>,
    );
  }

  if (state.isError || !state.profile) {
    return shell(
      <Stack align="center" gap="sm" py="xl">
        <Text fw={600}>We couldn&apos;t load your profile</Text>
        <Text size="sm" c="dimmed" ta="center" maw={360}>
          Something went wrong reaching the server. Nothing has been lost — try
          again in a moment.
        </Text>
        <Button variant="light" color="brand" onClick={state.refetch} mt="xs">
          Try again
        </Button>
      </Stack>,
    );
  }

  const { profile, organizationId, isWritable } = state;
  const readOnly = !isWritable;

  return shell(
    <Stack gap="lg">
      <ManageHeader
        title="Your profile"
        description="What your organization officially holds about you. Records show whether they've been verified against a document or are still your own account of them."
      />

      <ProfileHeader
        profile={profile}
        organizationId={organizationId}
        readOnly={readOnly}
      />

      <Grid columns={13} gap={16}>
        <Grid.Col span={{ base: 13, lg: 8 }}>
          <Stack gap="lg">
            {SECTION_GROUPS.map((group) => (
              <SectionGroupBlock
                key={group.id}
                group={group}
                profile={profile}
                organizationId={organizationId}
                readOnly={readOnly}
              />
            ))}
          </Stack>
        </Grid.Col>

        <Grid.Col span={{ base: 13, lg: 5 }}>
          <Stack gap="md">
            {state.subjectCompletion ? (
              <CompletionCard
                completion={state.subjectCompletion}
                awaitingReview={state.subjectCompletion.awaitingReview}
              />
            ) : null}
            <BiographyPanel
              profile={profile}
              organizationId={organizationId}
              readOnly={readOnly}
            />
            <HistoryTab organizationId={organizationId} />
          </Stack>
        </Grid.Col>
      </Grid>

      <Group justify="center" pb="md">
        <Text size="xs" c="dimmed" ta="center" maw={520}>
          Some sections may need permission your account doesn&apos;t have yet —
          those say so rather than failing. Records here are never deleted; the
          system keeps a history of what changed.
        </Text>
      </Group>
    </Stack>,
  );
}
