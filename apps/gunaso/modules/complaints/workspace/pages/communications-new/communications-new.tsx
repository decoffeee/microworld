"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";

import {
  Anchor,
  Center,
  Loader,
  Paper,
  Stack,
  Text,
  Title,
} from "@peppermint/ui";

import { useComplaint } from "../../workspace.hooks";
import { FeedbackForm, SupplementForm } from "./components";
import { useExistingFeedback } from "./communications-new.hooks";

/**
 * "Record what the complainant said" — UC-008.
 *
 * **The question:** what did the complainant add, or say about how this was
 * handled, when they have no way to type it themselves?
 *
 * ## Why this is a route, not a modal opened from the Communications tab
 *
 * Both acts this page performs are consequential enough to deserve their
 * own address bar entry and their own back button, rather than living
 * behind a "+ Add" trigger a clerk could dismiss half-filled without a
 * trace. Form A creates a record that cannot be un-created (only
 * superseded by moderation, elsewhere); Form B creates one that can never
 * be edited at all. Neither belongs in a transient overlay.
 *
 * ## Why this is two `FormWrapper`s, not one form with a mode toggle
 *
 * A supplement and a feedback verdict are different acts with different
 * consequences and different irreversibility — see each component's own
 * doc comment (`components/supplement-form`, `components/feedback-form`).
 * Collapsing them into one form with a switch would let a single dirty/
 * submit state describe two acts that do not share one, and would make it
 * possible to half-fill one while committing to the other.
 *
 * ## What this page deliberately does not own
 *
 * No page padding and no `ModuleErrorBoundary` — both belong to the
 * workspace shell this route mounts inside (`/complaints/[id]/`), which
 * already renders the header and tab bar above this content. No
 * `FormShell` either: it would add a second full-page header on top of the
 * shell's own, and this page's "two independent forms on one page" shape
 * does not fit `FormShell`'s single-form chrome anyway — see each form
 * component for why it renders its own compact header and submit row.
 *
 * ## Output contract
 *
 * - **Loading** — this page's own defensive fallback while `useComplaint`
 *   settles (in practice already in cache from the shell, per
 *   `workspace.hooks.ts`); `FeedbackForm` owns its own separate loading
 *   state for the existing-feedback read.
 * - **Empty** — N/A; both forms start with defined initial values.
 * - **No-results** — N/A; this is a capture page, not a list.
 * - **Request-failed** — owned per-form: `SupplementForm`'s and
 *   `FeedbackForm`'s own `finalSubmitFn` error paths, plus
 *   `FeedbackForm`'s dedicated existing-feedback-read failure state.
 * - **Permission-denied** — N/A for this page; routing/auth gates entry
 *   before it mounts.
 * - **Read-only** — Form B becomes `FeedbackReadOnlyView` once a feedback
 *   record exists; Form A has no read-only mode (a supplement is always a
 *   fresh capture).
 * - **Archived** — N/A; a soft-deleted complaint 404s at the shell and never
 *   reaches this page.
 * - **Conflicting edits** — N/A; both forms are create-only, never patched.
 * - **Unsaved changes** — deliberately absent on both forms; see each
 *   component's own doc comment for why.
 */
export function WorkspaceCommunicationsNew() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { data: complaint } = useComplaint(id);
  const existingFeedback = useExistingFeedback(id);

  const backHref = `/complaints/${id}/communications`;

  // Defensive only, matching `WorkspaceOverview` — `useComplaint` dedupes
  // onto the same request the shell already made, so this is not expected
  // to render in practice.
  if (!complaint) {
    return (
      <Center mih={160}>
        <Loader aria-label="Loading the complaint" size="sm" />
      </Center>
    );
  }

  return (
    <Stack gap="md" maw={860}>
      <Anchor component={Link} href={backHref} size="sm">
        ← Communications
      </Anchor>

      <Stack gap={4}>
        <Title order={4}>Record what the complainant said</Title>
        <Text c="dimmed" size="sm">
          They have no way to enter this themselves — you are typing it for
          them.
        </Text>
      </Stack>

      <SupplementForm
        complaintId={id}
        onRecorded={() => router.push(backHref)}
        onCancel={() => router.push(backHref)}
      />

      <Paper p="md" radius="sm" withBorder>
        <FeedbackForm
          complaintId={id}
          existingFeedback={existingFeedback.data}
          isLoadingExisting={existingFeedback.isLoading}
          isExistingFeedbackError={existingFeedback.isError}
          onRecorded={() => {
            // No navigation on success, deliberately: the read-only view
            // this page then renders (`FeedbackReadOnlyView`, driven by the
            // now-invalidated `useExistingFeedback` query) *is* the
            // confirmation that it was recorded — routing away would hide
            // the one screen that proves it worked.
          }}
        />
      </Paper>
    </Stack>
  );
}
