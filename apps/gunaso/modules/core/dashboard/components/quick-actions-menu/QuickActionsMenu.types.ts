import type { ReactNode } from "react";

import type { QueueDepths, Tone } from "../../dashboard.types";

/** One queue an operator can jump into, with how much is waiting there. */
export interface QuickActionQueue {
  key: keyof QueueDepths;
  /** Names the consequence, not the table — "Classify unclassified". */
  label: string;
  href: string;
  icon: ReactNode;
  /** Colours the count only, and only when the queue is an exception. */
  tone: Tone;
}

export interface QuickActionsMenuProps {
  /** Current depths. `undefined` while loading — counts render as a dash. */
  queues?: QueueDepths;
  loading?: boolean;
}
