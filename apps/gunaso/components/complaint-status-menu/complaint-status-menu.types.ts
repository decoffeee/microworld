import type { ComplaintStatus } from "@/modules/core/registry";

export interface ComplaintStatusMenuProps {
  /** The record the moves apply to. Also the href of a draft's register link. */
  complaintId: string;
  status: ComplaintStatus;
  /**
   * A draft — no public ID has been minted.
   *
   * Passed rather than derived from `status === "draft"` so the caller stays
   * honest about which field it actually read: the registry row branches on
   * `publicId`, and the workspace on `isRegistered`. Both are the freeze marker;
   * the status string is not.
   */
  isDraft: boolean;
  /** Matches the surrounding density. `xs` in a table row, `sm` in a header. */
  size?: "xs" | "sm";
  /**
   * Render the trigger as the whole cell: full width, full row height, square
   * corners, and the status tone as its surface instead of a dot.
   *
   * For a table column that is *only* this control. The caller must give the
   * cell `{ padding: 0, position: "relative" }` — the button stretches between
   * that cell's edges, so without the positioning it would anchor to whatever
   * ancestor is positioned instead. Inline uses (a header, a toolbar) leave it
   * off and get the neutral compact button.
   */
  fill?: boolean;
}
