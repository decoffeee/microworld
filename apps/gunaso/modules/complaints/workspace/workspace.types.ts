import type {
  ComplaintStatus,
  IdentityMode,
  SourceChannel,
} from "@/modules/core/registry";

/**
 * The workspace's data contract.
 *
 * Typed on the real `ComplaintDetailSerializer` shape (see
 * `.backend/gunaso/backend/complaints/serializers.py`), camel-cased. When the
 * contract digest lands, run `/sync-api gunaso complaints` and reconcile — only
 * `workspace.api.ts` moves with it.
 */

/** One instant, in both calendars, as every user-facing date arrives. */
export interface DualDate {
  bs: string;
  ad: string;
}

/**
 * The complainant, as read.
 *
 * `isRedacted` is the field to branch on — **never `mode`**. A confidential
 * identity comes back with every personal field `null` and `isRedacted: true`,
 * for administrators too; an anonymous one comes back with the same nulls and
 * `isRedacted: false`, because there was never anything to hide. Rendering both
 * the same way tells the operator that a record with a phone number on file has
 * no phone number.
 */
export interface ComplainantIdentity {
  mode: IdentityMode;
  fullName: string | null;
  phone: string | null;
  email: string | null;
  address: string | null;
  recordedOnBehalfOf: string | null;
  relationshipToAffected: string | null;
  involvesVulnerablePerson: boolean;
  isRedacted: boolean;
  /** How many times an administrator has revealed this identity. */
  revealCount: number;
  lastRevealedAt: DualDate | null;
}

/** The complaint as the workspace reads it. */
export interface ComplaintRecord {
  id: string;
  publicId: string | null;
  title: string;
  status: ComplaintStatus;

  /** The complainant's account, frozen at registration. */
  description: string;
  /** The one narrative field still editable after registration. */
  staffSummary: string;

  sourceChannel: SourceChannel;
  sourceReference: string;
  verificationNote: string;

  identity: ComplainantIdentity;

  registeredAt: DualDate | null;
  registeredBy: string;
  createdAt: DualDate;
  createdBy: string;

  closedAt: DualDate | null;
  closedBy: string;
  closureReason: string;
  reopenCount: number;

  /** Content freezes at registration; the edit surfaces read this, not `status`. */
  isRegistered: boolean;

  /** Drives the Attachments tab's count in the tab bar. */
  attachmentCount: number;
  /** `null` when unclassified — a real, expected state, not an error. */
  classificationId: string | null;
  /** The duplicate group this complaint is linked into, if any. */
  groupCode: string | null;
}

/** The seven tabs, in the order they are read. */
export type WorkspaceTab =
  | "overview"
  | "classification"
  | "duplicates"
  | "communications"
  | "attachments"
  | "forwarding"
  | "history";

/**
 * A lifecycle move the operator may make from the current status.
 *
 * Computed from the record's state against the transition map — **never from
 * the status enum**. Three statuses (`ready_to_forward`, `forwarded`,
 * `forwarding_failed`) can only ever be reached as a consequence of a real
 * handoff, so they never appear in this list however the record is shaped.
 */
export interface StatusMove {
  to: ComplaintStatus;
  /** Names the act, e.g. `"Mark resolved"`. */
  label: string;
  /** What this does, shown in the confirmation. */
  consequence: string;
  /**
   * Whether a reason is required.
   *
   * The rule is easy to get backwards: a reason is required whenever the
   * **current** status is `closed` or `resolved`, not whenever the target is.
   */
  requiresReason: boolean;
  destructive?: boolean;
  /**
   * Which way along the lifecycle this move goes.
   *
   * Not derived from a rank: `awaiting_manual_update` has no position on the
   * journey at all — it says the office is waiting on someone outside it, and
   * a complaint can enter it from almost anywhere and leave to almost
   * anywhere. Calling that "back" would be a lie, and calling it "forward"
   * a worse one, so it is its own direction.
   */
  direction: StatusMoveDirection;
}

/**
 * `advance` closes the matter out, `back` returns it to work, `hold` parks it
 * on someone outside this office.
 */
export type StatusMoveDirection = "advance" | "back" | "hold";

/**
 * What kind of act a move is — what a glyph and its colour encode wherever a
 * move is offered.
 *
 * Deliberately **not** `StatusMoveDirection`. `advance` covers both marking a
 * complaint resolved and closing it for good, and those two must not wear the
 * same mark: one says the matter was dealt with, the other says the record
 * stops accepting work. Computed by `moveNature`, never stored on the move.
 */
export type MoveNature = "finish" | "stop" | "return" | "park";
