export interface StepSeries {
  id: string;
  /** Samples, oldest first. */
  values: number[];
  /** `ink` for the primary series, `grey` for a comparison. */
  tone: "ink" | "grey";
  /** Printed at the line's end, in place of a legend. */
  endLabel?: string;
  /** From this index the line is drawn in red — the part that matters. */
  emphasisFrom?: number;
}

export interface StepChartProps {
  series: StepSeries[];
  /** Plot width in px, before any end-label gutter. */
  width: number;
  height: number;
  /** Value range. Derived from the data, with air, when omitted. */
  domain?: [number, number];
  /** Axis labels at sample indices. */
  ticks?: { index: number; label: string }[];
  /** One vertical stem with a label. */
  annotation?: { index: number; label: string } | null;
  /** Draw the dotted zero rule. */
  zeroRule?: boolean;
  /** Labels at the two ends of the axis, when there are no ticks. */
  fromLabel?: string;
  toLabel?: string;
  /** Accessible name — what the chart shows, in a sentence. */
  label: string;
}
