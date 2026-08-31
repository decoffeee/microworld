"use client";

/**
 * Profiles mutation hooks. Same shape as `lib/work/mutations.ts`: a private
 * wrapper runs the command, invalidates the affected keys, and surfaces a
 * success/error notification through the frozen `getProfilesErrorMessage`.
 *
 * One deliberate difference from the work layer: a `403` here is an ordinary
 * outcome rather than an exception, because this module enforces its permission
 * keys on every action and an employee typically holds none of the section
 * keys. Surfaces that want to render an inline explanation instead of a red
 * toast pass `notifyError: false` and branch on `isProfilesPermissionDenied`.
 */

import {
  notifications,
  useMutation,
  useQueryClient,
  type QueryKey,
} from "@peppermint/ui";

import {
  addProfileName,
  archiveProfile,
  createProfile,
  createSectionItem,
  restoreProfile,
  retireProfilePhoto,
  reviewProfile,
  setCurrentPhoto,
  setPrimaryName,
  updateMyBiography,
  updateProfile,
  updateProfileName,
  updateSectionItem,
  uploadProfilePhoto,
  verifyProfile,
  type CreateProfilePayload,
  type SectionCreateArgs,
  type SectionUpdateArgs,
  type ReasonPayload,
  type ReviewProfilePayload,
} from "./commands";
import { getProfilesErrorMessage } from "./errors";
import { profileKeys } from "./queryKeys";
import type {
  EmployeeProfileWrite,
  ProfileBiographyWrite,
  ProfileNameUpdate,
  ProfileNameWrite,
  ProfilePhotoUpload,
  SectionSegment,
  SectionWriteMap,
} from "./types";

interface ProfilesMutationOptions<TData, TVars> {
  mutationFn: (vars: TVars) => Promise<TData>;
  successMessage: string;
  invalidateKeys: QueryKey[];
  /**
   * Set `false` when the caller owns error feedback — a form that renders the
   * message inline, or a step that turns a `403` into an explanatory panel
   * rather than a toast.
   */
  notifyError?: boolean;
}

function useProfilesMutation<TData, TVars>(
  options: ProfilesMutationOptions<TData, TVars>,
) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: options.mutationFn,
    onSuccess: () => {
      options.invalidateKeys.forEach((queryKey) =>
        queryClient.invalidateQueries({ queryKey }),
      );
      notifications.show({ message: options.successMessage, color: "green" });
    },
    onError: (error: unknown) => {
      if (options.notifyError === false) return;
      notifications.show({
        message: getProfilesErrorMessage(error),
        color: "red",
      });
    },
  });
}

/**
 * Keys touched by any write to a profile.
 *
 * `profiles()` covers the detail, its completion, and every parameterised
 * `profileList` in one entry — React Query matches by prefix, and the list keys
 * embed their params, so invalidating a single list would leave every other
 * page and filter combination stale.
 *
 * `directory()` goes too: a name, photo, skill or language change alters the
 * directory card immediately, and a stale colleague card is a worse outcome
 * than re-fetching a screen that is usually not even mounted.
 *
 * What this must NOT reach is anything whose *read* writes to the audit trail —
 * `/{id}/history/`, `/{id}/access-events/`, the emergency-contacts list, and
 * photo byte fetches. Those deliberately sit outside the `profiles()` prefix
 * (see `./queryKeys`), because a prefix match would mean saving a skill
 * refetches every one of them that happens to be mounted and records a
 * restricted-data read against someone who did nothing of the kind. Sections
 * are invalidated individually by the write that touches them, never as a group.
 */
function profileWriteKeys(
  profileId: string,
  organization?: string,
): QueryKey[] {
  return [
    profileKeys.profiles(),
    profileKeys.directory(),
    profileKeys.meProfile(organization),
    profileKeys.meCompletion(organization),
  ];
}

/* ------------------------------------------------------------------------ */
/* Self-service                                                              */
/* ------------------------------------------------------------------------ */

/**
 * The one profile write an ordinary employee can always make — authorized by
 * ownership, no `profiles.*` provisioning needed. Editing a verified biography
 * reverts it to unverified.
 */
export function useUpdateMyBiography(organization?: string) {
  return useProfilesMutation({
    mutationFn: (payload: ProfileBiographyWrite) =>
      updateMyBiography(payload, organization),
    successMessage: "Saved",
    invalidateKeys: [
      profileKeys.meProfile(organization),
      profileKeys.meCompletion(organization),
    ],
  });
}

/* ------------------------------------------------------------------------ */
/* Administrative root profile                                               */
/* ------------------------------------------------------------------------ */

export function useCreateProfile() {
  return useProfilesMutation({
    mutationFn: (payload: CreateProfilePayload) => createProfile(payload),
    successMessage: "Profile created",
    invalidateKeys: [profileKeys.profiles()],
  });
}

/** Remember the first update flips `draft` → `active` irreversibly. */
export function useUpdateProfile(profileId: string, organization?: string) {
  return useProfilesMutation({
    mutationFn: (payload: EmployeeProfileWrite & ReasonPayload) =>
      updateProfile(profileId, payload),
    successMessage: "Profile updated",
    invalidateKeys: profileWriteKeys(profileId, organization),
  });
}

export function useVerifyProfile(profileId: string, organization?: string) {
  return useProfilesMutation({
    mutationFn: (payload: Parameters<typeof verifyProfile>[1]) =>
      verifyProfile(profileId, payload),
    successMessage: "Verified",
    invalidateKeys: profileWriteKeys(profileId, organization),
  });
}

export function useArchiveProfile(profileId: string) {
  return useProfilesMutation({
    mutationFn: (payload: { reason: string }) =>
      archiveProfile(profileId, payload),
    successMessage: "Profile archived",
    invalidateKeys: profileWriteKeys(profileId),
  });
}

export function useRestoreProfile(profileId: string) {
  return useProfilesMutation({
    mutationFn: (payload?: ReasonPayload) => restoreProfile(profileId, payload),
    successMessage: "Profile restored",
    invalidateKeys: profileWriteKeys(profileId),
  });
}

export function useReviewProfile(profileId: string, organization?: string) {
  return useProfilesMutation({
    mutationFn: (payload: ReviewProfilePayload) =>
      reviewProfile(profileId, payload),
    successMessage: "Review recorded",
    invalidateKeys: profileWriteKeys(profileId, organization),
  });
}

/* ------------------------------------------------------------------------ */
/* Names                                                                     */
/* ------------------------------------------------------------------------ */

function nameKeys(profileId: string, organization?: string): QueryKey[] {
  return [
    profileKeys.names(profileId),
    ...profileWriteKeys(profileId, organization),
  ];
}

export function useAddProfileName(profileId: string, organization?: string) {
  return useProfilesMutation({
    mutationFn: (payload: ProfileNameWrite) =>
      addProfileName(profileId, payload),
    successMessage: "Name added",
    invalidateKeys: nameKeys(profileId, organization),
  });
}

export function useUpdateProfileName(profileId: string, organization?: string) {
  return useProfilesMutation({
    mutationFn: (vars: { nameId: string; payload: ProfileNameUpdate }) =>
      updateProfileName(profileId, vars.nameId, vars.payload),
    successMessage: "Name updated",
    invalidateKeys: nameKeys(profileId, organization),
  });
}

/** The only correct way to change which name is primary. */
export function useSetPrimaryName(profileId: string, organization?: string) {
  return useProfilesMutation({
    mutationFn: (nameId: string) => setPrimaryName(profileId, nameId),
    successMessage: "Primary name updated",
    invalidateKeys: nameKeys(profileId, organization),
  });
}

/* ------------------------------------------------------------------------ */
/* Photos                                                                    */
/* ------------------------------------------------------------------------ */

/**
 * Photo writes invalidate the profile as well as the current-photo key,
 * because `current_photo` is embedded on the profile detail shape and would
 * otherwise keep showing the superseded image.
 */
function photoKeys(profileId: string, organization?: string): QueryKey[] {
  return [
    profileKeys.currentPhoto(profileId),
    ...profileWriteKeys(profileId, organization),
  ];
}

export function useUploadProfilePhoto(
  profileId: string,
  organization?: string,
) {
  return useProfilesMutation({
    mutationFn: (payload: ProfilePhotoUpload) =>
      uploadProfilePhoto(profileId, payload),
    successMessage: "Photo updated",
    invalidateKeys: photoKeys(profileId, organization),
  });
}

export function useSetCurrentPhoto(profileId: string, organization?: string) {
  return useProfilesMutation({
    mutationFn: (photoId: string) => setCurrentPhoto(profileId, photoId),
    successMessage: "Photo updated",
    invalidateKeys: photoKeys(profileId, organization),
  });
}

/** Retires rather than deletes — the copy must not say "deleted". */
export function useRetireProfilePhoto(
  profileId: string,
  organization?: string,
) {
  return useProfilesMutation({
    mutationFn: (photoId: string) => retireProfilePhoto(profileId, photoId),
    successMessage: "Photo retired",
    invalidateKeys: photoKeys(profileId, organization),
  });
}

/* ------------------------------------------------------------------------ */
/* Sections                                                                  */
/* ------------------------------------------------------------------------ */

function sectionKeys(
  profileId: string,
  segment: SectionSegment,
  organization?: string,
): QueryKey[] {
  return [
    profileKeys.section(profileId, segment),
    ...profileWriteKeys(profileId, organization),
  ];
}

/**
 * The commands take `(segment, payload)` as a correlated tuple so a mismatched
 * pair cannot type-check. TypeScript can't verify that correlation from inside
 * a generic function — it only knows `S extends SectionSegment`, not which
 * member — so forwarding from these hooks needs one cast.
 *
 * It is confined to these two lines deliberately. The hooks' own signatures
 * stay correlated for a literal segment, and any dynamic caller that reaches
 * for the commands directly still gets the checked form.
 */
type SectionCommandArgs = SectionCreateArgs<SectionSegment>;
type SectionUpdateCommandArgs = SectionUpdateArgs<SectionSegment>;

/**
 * Create a record in one section. Generic over the segment so the payload is
 * checked against that section's write shape at the call site.
 */
export function useCreateSectionItem<S extends SectionSegment>(
  profileId: string,
  segment: S,
  options?: { organization?: string; notifyError?: boolean },
) {
  return useProfilesMutation({
    mutationFn: (payload: SectionWriteMap[S]) =>
      createSectionItem(
        profileId,
        ...([segment, payload] as unknown as SectionCommandArgs),
      ),
    successMessage: "Saved",
    invalidateKeys: sectionKeys(profileId, segment, options?.organization),
    notifyError: options?.notifyError,
  });
}

/**
 * Update a record in one section. **Warn the user first when the record is
 * verified** — saving silently reverts it to unverified unless they hold
 * verify authority (`editRevertsVerification` in `./mappers`).
 */
export function useUpdateSectionItem<S extends SectionSegment>(
  profileId: string,
  segment: S,
  options?: { organization?: string; notifyError?: boolean },
) {
  return useProfilesMutation({
    mutationFn: (vars: {
      itemId: string;
      payload: Partial<SectionWriteMap[S]>;
    }) =>
      updateSectionItem(
        profileId,
        ...([
          segment,
          vars.itemId,
          vars.payload,
        ] as unknown as SectionUpdateCommandArgs),
      ),
    successMessage: "Saved",
    invalidateKeys: sectionKeys(profileId, segment, options?.organization),
    notifyError: options?.notifyError,
  });
}
