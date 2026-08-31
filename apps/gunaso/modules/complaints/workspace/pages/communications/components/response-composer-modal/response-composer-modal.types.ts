import type { ResponseFormValues } from "../../communications.types";

export interface ResponseComposerModalProps {
  opened: boolean;
  /** `null` — composing new. Set — correcting that response's wording. */
  editing: { id: string; title: string; body: string } | null;
  onClose: () => void;
  onSubmit: (values: ResponseFormValues) => Promise<void>;
}
