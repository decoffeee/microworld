import type { DeliveryAttempt } from "../../handoff.types";

export interface AttemptsTableProps {
  attempts: DeliveryAttempt[];
  /**
   * True when the address that produced a `gave_up` outcome was rejected by
   * the mail server (SMTP 550) — drives the "fix it in the console" guidance
   * under the trail, which is wrong advice for a transient failure.
   */
  addressRejected: boolean;
}
