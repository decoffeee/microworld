export interface LinkMemberFormValues extends Record<string, unknown> {
  publicId: string;
}

export interface LinkMemberModalProps {
  opened: boolean;
  onClose: () => void;
  onSubmit: (publicId: string) => Promise<void>;
}
