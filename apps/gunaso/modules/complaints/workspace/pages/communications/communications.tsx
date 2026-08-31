"use client";

import { useParams } from "next/navigation";
import { useState } from "react";

import { SimpleGrid, Stack } from "@peppermint/ui";

import {
  FeedbackCard,
  NoteComposerModal,
  NoteList,
  ResponseComposerModal,
  ResponseList,
  SupplementList,
} from "./components";
import {
  useActivateNote,
  useArchiveResponse,
  useComposeResponse,
  useCorrectResponse,
  useFeedback,
  useMarkResponseReady,
  useNotes,
  usePublishResponse,
  useResponses,
  useReturnResponseToDraft,
  useSupplements,
  useWriteNote,
} from "./communications.hooks";
import type { PublicResponse } from "./communications.types";

/**
 * Communications tab — every message that has ever crossed this complaint's
 * boundary, in either direction, and the two lines it must never blur:
 * internal vs public, and status vs visibility.
 *
 * **The question:** what has this office told the complainant, what has it
 * only told itself, and what did the complainant say back?
 *
 * The complaint record itself (header, status, tab bar) belongs to
 * `WorkspaceShell` — this component owns only the four feeds beneath it, and
 * assumes a valid complaint id because it never mounts until the shell has
 * already resolved one.
 */
export function WorkspaceCommunications() {
  const params = useParams<{ id: string }>();
  const complaintId = params.id;

  const [noteModalOpened, setNoteModalOpened] = useState(false);
  const [responseModal, setResponseModal] = useState<{
    opened: boolean;
    editing: PublicResponse | null;
  }>({ opened: false, editing: null });

  const notesQuery = useNotes(complaintId);
  const responsesQuery = useResponses(complaintId);
  const supplementsQuery = useSupplements(complaintId);
  const feedbackQuery = useFeedback(complaintId);

  const writeNote = useWriteNote(complaintId);
  const activateNote = useActivateNote(complaintId);
  const composeResponse = useComposeResponse(complaintId);
  const markReady = useMarkResponseReady(complaintId);
  const publish = usePublishResponse(complaintId);
  const returnToDraft = useReturnResponseToDraft(complaintId);
  const correct = useCorrectResponse(complaintId);
  const archive = useArchiveResponse(complaintId);

  // Whichever single-response mutation is in flight decides which row shows
  // a loading state — there is never more than one at once from this UI.
  const pendingResponseId =
    (markReady.isPending && markReady.variables) ||
    (publish.isPending && publish.variables) ||
    (returnToDraft.isPending && returnToDraft.variables) ||
    (archive.isPending && archive.variables) ||
    (correct.isPending && correct.variables?.responseId) ||
    null;

  return (
    <Stack gap="lg">
      <SimpleGrid cols={{ base: 1, md: 2 }} spacing="md">
        <NoteList
          isActivating={activateNote.isPending}
          isError={notesQuery.isError}
          isLoading={notesQuery.isLoading}
          notes={notesQuery.data}
          onActivate={(noteId) => activateNote.mutate(noteId)}
          onRetry={() => void notesQuery.refetch()}
          onWriteNote={() => setNoteModalOpened(true)}
        />

        <ResponseList
          isError={responsesQuery.isError}
          isLoading={responsesQuery.isLoading}
          pendingResponseId={pendingResponseId || null}
          responses={responsesQuery.data}
          onArchive={(id) => archive.mutate(id)}
          onCompose={() => setResponseModal({ opened: true, editing: null })}
          onCorrect={(response) =>
            setResponseModal({ opened: true, editing: response })
          }
          onPublish={(id) => publish.mutate(id)}
          onReady={(id) => markReady.mutate(id)}
          onRetry={() => void responsesQuery.refetch()}
          onReturnToDraft={(id) => returnToDraft.mutate(id)}
        />
      </SimpleGrid>

      <SimpleGrid cols={{ base: 1, md: 2 }} spacing="md">
        <SupplementList
          complaintId={complaintId}
          isError={supplementsQuery.isError}
          isLoading={supplementsQuery.isLoading}
          supplements={supplementsQuery.data}
          onRetry={() => void supplementsQuery.refetch()}
        />

        <FeedbackCard
          complaintId={complaintId}
          feedback={feedbackQuery.data}
          isError={feedbackQuery.isError}
          isLoading={feedbackQuery.isLoading}
          onRetry={() => void feedbackQuery.refetch()}
        />
      </SimpleGrid>

      <NoteComposerModal
        opened={noteModalOpened}
        onClose={() => setNoteModalOpened(false)}
        onSubmit={async (body) => {
          await writeNote.mutateAsync({ body });
        }}
      />

      <ResponseComposerModal
        editing={responseModal.editing}
        opened={responseModal.opened}
        onClose={() => setResponseModal({ opened: false, editing: null })}
        onSubmit={async (values) => {
          if (responseModal.editing) {
            await correct.mutateAsync({
              responseId: responseModal.editing.id,
              values,
            });
          } else {
            await composeResponse.mutateAsync(values);
          }
        }}
      />
    </Stack>
  );
}
