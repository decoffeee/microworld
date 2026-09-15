import type { CustomerOption } from "../../orders.types";

export interface CustomerPickerProps {
  value: string;
  onChange: (id: string, customer?: CustomerOption) => void;
  error?: React.ReactNode;
  disabled?: boolean;
}
