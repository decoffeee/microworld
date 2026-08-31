import type { NotificationDispatchAttempt } from "../../notification-compose.types";

export interface AttemptsTableProps {
  attempts: NotificationDispatchAttempt[];
  /** True for an `sms` event — see the module's `docs/AI.md` on the gateway gap. */
  isSmsChannel: boolean;
}
