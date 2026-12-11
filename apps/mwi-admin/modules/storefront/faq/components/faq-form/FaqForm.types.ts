import type { ModalFormComponentProps } from "@peppermint/admin";

import type { FaqAdmin, FaqFormValues } from "../../faq.types";

/** The create and edit modal's form — the shell's form contract, named. */
export type FaqFormProps = ModalFormComponentProps<FaqAdmin, FaqFormValues>;

export interface FaqFormFieldsProps {
  /** The create/edit mutation is in flight. */
  isLoading: boolean;
}
