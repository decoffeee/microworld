export interface ConfirmHandoffFormProps {
  loading: boolean;
  returning: boolean;
  onConfirm: (reason: string) => void;
  onReturnToDraft: () => void;
}
