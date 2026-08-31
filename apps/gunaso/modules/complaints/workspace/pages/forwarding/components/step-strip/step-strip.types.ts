import type { ForwardingStepKey } from "../../forwarding.constants";

export interface StepStripProps {
  /** The step this screen is currently showing. */
  current: ForwardingStepKey;
  /**
   * Steps before `current`, marked done. Purely visual — this component
   * never infers completion from the event's own status.
   */
  completed?: ForwardingStepKey[];
  /**
   * `row` is the horizontal strip a wide screen can carry; `timeline` is the
   * vertical `Timeline` the workspace rail uses. Same five steps, same order,
   * two shapes — never two orderings.
   */
  orientation?: "row" | "timeline";
}
