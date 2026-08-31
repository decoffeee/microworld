import type { InternalNote } from "../../communications.types";

export interface NoteListProps {
  notes: InternalNote[] | undefined;
  isLoading: boolean;
  isError: boolean;
  onRetry: () => void;
  onWriteNote: () => void;
  onActivate: (noteId: string) => void;
  isActivating: boolean;
}
