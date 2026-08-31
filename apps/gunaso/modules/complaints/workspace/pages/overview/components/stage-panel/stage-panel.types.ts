import type {
  ComplaintRecord,
  StatusMove,
  StatusMoveDirection,
} from "../../../../workspace.types";
export interface StagePanelProps {
  complaint: ComplaintRecord;
}

export interface StageMoveGroupProps {
  /** Drives the group's glyph — never matched off the title string. */
  direction: StatusMoveDirection;
  title: string;
  hint: string;
  moves: StatusMove[];
  isPending: boolean;
  onMove: (move: StatusMove) => void;
}

export interface MoveButtonProps {
  move: StatusMove;
  isPending: boolean;
  onMove: (move: StatusMove) => void;
}

/** The screen that completes a stage, where a form rather than a status owns it. */
export interface StageGateway {
  label: string;
  href: string;
}
