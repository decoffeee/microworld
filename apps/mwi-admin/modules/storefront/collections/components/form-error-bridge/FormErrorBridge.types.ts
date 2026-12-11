import type { FieldErrorSetter } from "../../collections.types";

export interface FormErrorBridgeProps {
  /** Receives the form's field-error setter; keep it in a ref. */
  onReady: (setter: FieldErrorSetter) => void;
}
