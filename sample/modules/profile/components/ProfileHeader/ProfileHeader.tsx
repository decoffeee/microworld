"use client";

import { Alert, Group, Paper, Stack, Text, Title } from "@peppermint/ui";
import { ArchiveIcon } from "@phosphor-icons/react/dist/csr/Archive";

import { MonoText, StatusPill } from "@/components";
import { tokens } from "@/config/design";
import {
  PROFILE_STATUS_LABEL,
  pickPrimaryName,
  resolveNameText,
  resolveProfileName,
} from "@/lib/profiles";
import { PhotoManager } from "../PhotoManager";
import { VerificationBadge } from "../VerificationBadge";
import type { ProfileHeaderProps } from "../../Profile.types";

/**
 * Who this is, and how much of it the organization has checked.
 *
 * The page-level anchor. It answers the identity question once so nothing below
 * has to repeat it, and it carries the verification roll-up as a fact — a badge
 * beside the name — rather than as something to act on.
 *
 * The Devanagari form is shown under the Latin one when they differ, because
 * both are real names here rather than a translation of each other.
 */
export function ProfileHeader({
  profile,
  organizationId,
  readOnly,
}: ProfileHeaderProps) {
  const displayName = resolveProfileName(profile);
  const primary = pickPrimaryName(profile.names);
  const devanagari = primary ? resolveNameText(primary, "np") : "";
  const showDevanagari = devanagari && devanagari !== displayName;

  const position = profile.current_position;
  const unit = profile.current_unit;

  return (
    <Stack gap="md">
      {readOnly ? (
        <Alert
          variant="light"
          color="gray"
          icon={<ArchiveIcon size={16} aria-hidden />}
          title="This profile is archived"
        >
          You can still read everything here, but nothing can be changed while
          it stays archived. An administrator can restore it.
        </Alert>
      ) : null}

      <Paper withBorder radius="md" p="lg">
        <Group align="flex-start" wrap="nowrap" gap="lg">
          <PhotoManager
            profile={profile}
            organizationId={organizationId}
            readOnly={readOnly}
          />

          <Stack gap={8} style={{ minWidth: 0, flex: 1 }}>
            <Group gap="sm" align="center" wrap="wrap">
              <Title order={1} fz="xl" lh={1.2}>
                {displayName || "Unnamed"}
              </Title>
              <VerificationBadge status={profile.verification_status} />
              {profile.profile_status !== "active" ? (
                <StatusPill dot>
                  {PROFILE_STATUS_LABEL[profile.profile_status]}
                </StatusPill>
              ) : null}
            </Group>

            {showDevanagari ? (
              <Text size="sm" c="dimmed">
                {devanagari}
              </Text>
            ) : null}

            {position || unit ? (
              <Text size="sm">
                {position?.position_title_en || position?.position_title_np}
                {position && unit ? " · " : ""}
                {unit?.unit_name_en || unit?.unit_name_np}
              </Text>
            ) : (
              <Text size="sm" c="dimmed">
                No position recorded for you yet.
              </Text>
            )}

            {profile.biography_summary ? (
              <Text size="sm" c="dimmed">
                {profile.biography_summary}
              </Text>
            ) : null}

            <Group gap="xs" mt={4}>
              <Text size="xs" c={tokens.muted}>
                In the directory:
              </Text>
              <Text size="xs" fw={600}>
                {profile.is_directory_visible ? "Yes" : "No"}
              </Text>
              {profile.membership_id ? (
                <MonoText fz="10px" c={tokens.muted}>
                  {profile.membership_id.slice(0, 8)}
                </MonoText>
              ) : null}
            </Group>
          </Stack>
        </Group>
      </Paper>
    </Stack>
  );
}
