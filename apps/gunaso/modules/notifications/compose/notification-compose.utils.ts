import type {
  ComplaintOccurrence,
  NotificationComplaintContext,
} from "./notification-compose.types";

/**
 * Fills a template's `{{variableKey}}` placeholders from a value map.
 *
 * Shared between `notification-compose.fixtures.ts` (which renders the frozen
 * `subject`/`body` at queue time) and the compose page's live preview (which
 * renders the same wording from the in-progress form values, so what the
 * operator sees under "Exactly what will be sent" is produced by the identical
 * function that will freeze it). An unresolved key renders as empty rather than
 * leaving the raw `{{...}}` on screen — a blank is a visible prompt to fill the
 * field above it; a stray brace pair reads as a bug.
 */
export function renderTemplate(
  text: string,
  variables: Record<string, string>,
): string {
  return text.replace(
    /{{\s*(\w+)\s*}}/g,
    (_, key: string) => variables[key] ?? "",
  );
}

/**
 * Resolves one template variable's starting value from the complaint and the
 * selected occurrence. Called once, when the operator picks (or changes) the
 * occurrence — see `ComposeSections`'s occurrence handler — never re-run
 * automatically, so a value the operator has since edited by hand is not
 * silently overwritten by anything but a fresh occurrence pick.
 *
 * This is the one place that knows what each `TemplateVariableKey` means.
 * Adding a variable a template can reference means adding a case here and a
 * label in `VARIABLE_LABELS` (`.constants.ts`) — the generated-field mechanism
 * itself (`VariableFields`) needs no change.
 */
export function resolveVariableValue(
  key: string,
  complaint: NotificationComplaintContext,
  occurrence: ComplaintOccurrence | undefined,
): string {
  switch (key) {
    case "complaintPublicId":
      return complaint.publicId;
    case "publicStatus":
      return complaint.publicStatusLabel;
    case "complainantName":
      return complaint.complainantName;
    case "occurrenceDate":
      return occurrence?.occurredAtBs ?? "";
    case "destinationBodyName":
      return complaint.destinationBodyName;
    case "resolutionSummary":
      return complaint.resolutionSummary;
    default:
      return "";
  }
}
