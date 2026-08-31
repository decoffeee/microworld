import type { PipelineStageKey } from "../../../../components/complaint-pipeline";
import type { StageGateway } from "./stage-panel.types";

/**
 * The screen that completes each stage.
 *
 * Three of the five stages are not a status change at all — they are finished
 * by filling in a form, and the status follows from that. Offering a "next
 * stage" button that set the status directly would let an operator mark a
 * complaint classified without classifying it, or forwarded without a message
 * ever leaving the ministry. So the panel sends them to the screen that does
 * the work instead, and the two stages that *are* a status change
 * (`settled`, and returning to work) get real buttons.
 */
const STAGE_GATEWAYS: Partial<Record<PipelineStageKey, StageGateway>> = {
  registered: {
    label: "Go to the register screen",
    href: "/registry/{id}/edit",
  },
  classified: {
    label: "Open Classification",
    href: "/complaints/{id}/classification",
  },
  ready: { label: "Open Forwarding", href: "/complaints/{id}/forwarding" },
  forwarded: { label: "Open Forwarding", href: "/complaints/{id}/forwarding" },
  // `settled` has none: marking a complaint resolved is a status move, and it
  // is offered as a button in the Advance group.
};

export function stageGateway(
  key: PipelineStageKey,
  complaintId: string,
): StageGateway | null {
  const gateway = STAGE_GATEWAYS[key];
  if (!gateway) return null;
  return { ...gateway, href: gateway.href.replace("{id}", complaintId) };
}
