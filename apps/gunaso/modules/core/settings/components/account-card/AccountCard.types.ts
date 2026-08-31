import type { SessionUser } from "@/modules/core/auth";

export interface AccountCardProps {
  /**
   * `null` while `useSessionUser` has nothing yet — the store is empty and its
   * fallback query hasn't resolved. In practice `LayoutStaff` has already
   * gated every route under `/settings` on a session existing, so this is a
   * brief flash rather than a durable state, but the card still has to draw
   * something for that frame rather than assume the value is always present.
   */
  user: SessionUser | null;
}
