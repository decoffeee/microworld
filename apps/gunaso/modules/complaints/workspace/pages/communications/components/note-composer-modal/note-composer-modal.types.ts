export interface NoteComposerModalProps {
  opened: boolean;
  onClose: () => void;
  onSubmit: (body: string) => Promise<void>;
}
