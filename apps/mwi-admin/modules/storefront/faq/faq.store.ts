import { create } from "zustand";

import type { FaqFieldErrors } from "./faq.types";

/**
 * The server's field-level refusal of the last create/edit.
 *
 * `ModalTableShell` owns the request and shows one notification on failure, but
 * the form never sees the error — so the API wrapper in `faq.hooks.ts` parks the
 * per-field messages here and the form (which is mounted exactly while the modal
 * is open) copies them onto its fields. Cleared on submit and when the form
 * unmounts, so a stale message never greets the next modal.
 */
interface FaqServerErrorsState {
  errors: FaqFieldErrors;
  setErrors: (errors: FaqFieldErrors) => void;
  clear: () => void;
}

export const useFaqServerErrors = create<FaqServerErrorsState>((set) => ({
  errors: {},
  setErrors: (errors) => set({ errors }),
  clear: () => set({ errors: {} }),
}));
