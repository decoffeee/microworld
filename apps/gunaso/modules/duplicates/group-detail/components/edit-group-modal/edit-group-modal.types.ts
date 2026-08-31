import type { GroupEditValues } from "../../group-detail.types";

export interface EditGroupModalProps {
  opened: boolean;
  currentTitle: string;
  currentSummary: string;
  onClose: () => void;
  onSubmit: (values: GroupEditValues) => Promise<void>;
}
