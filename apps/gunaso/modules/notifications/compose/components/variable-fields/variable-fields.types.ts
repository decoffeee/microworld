export interface VariableFieldsProps {
  /** The active template's own placeholder list — see `.types.ts` → `NotificationTemplate`. */
  variableKeys: string[];
  errors?: Record<string, string | undefined>;
}
