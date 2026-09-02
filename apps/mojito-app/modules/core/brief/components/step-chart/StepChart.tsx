"use client";

import { scale, stepPath } from "../../brief.utils";

import classes from "./StepChart.module.css";
import type { StepChartProps, StepSeries } from "./StepChart.types";

const PAD_TOP = 6;
const AXIS_BAND = 20;
const END_CELL = 8;
const DOT_STEP = 5;
const LABEL_GAP = 12;

/**
 * A time series drawn as horizontal and vertical steps, never curves.
 *
 * One component serves the hero (one series, a dotted zero rule, the tail in
 * red, one annotation) and the signal (two series, labelled at the line end).
 * The variation is data, not markup: a series carries its tone, its optional
 * end label, and the index its emphasis starts from.
 *
 * The zero rule is a run of 2px cells rather than a dashed stroke — dashing
 * reads as "projection" on a chart, and this is a baseline. The end cell is a
 * square, not a circle, for the same reason every mark on the board is.
 */
export function StepChart({
  series,
  width,
  height,
  domain,
  ticks = [],
  annotation = null,
  zeroRule = true,
  fromLabel,
  toLabel,
  label,
}: StepChartProps) {
  const plotWidth = width;
  const plotBottom = height - AXIS_BAND;
  const [min, max] = domain ?? extent(series);
  const y = scale([min, max], [plotBottom, PAD_TOP]);
  const length = Math.max(...series.map((s) => s.values.length), 2);
  const x = scale([0, length - 1], [0, plotWidth]);
  const zero = Math.round(y(0));

  const labelWidth = series.some((s) => s.endLabel) ? 90 : 0;

  return (
    <svg
      aria-label={label}
      className={classes.root}
      height={height}
      role="img"
      shapeRendering="crispEdges"
      viewBox={`0 0 ${width + labelWidth} ${height}`}
      width="100%"
    >
      {zeroRule && zero >= PAD_TOP && zero <= plotBottom ? (
        <>
          <DottedRule x1={0} x2={plotWidth} y={zero} />
          <text className={classes.axis} x={0} y={zero - 5}>
            0
          </text>
        </>
      ) : null}

      {annotation ? (
        <>
          <rect
            className={classes.stem}
            height={plotBottom - PAD_TOP}
            width={1}
            x={Math.round(x(annotation.index))}
            y={PAD_TOP}
          />
          <text
            className={classes.annotation}
            textAnchor="end"
            x={Math.round(x(annotation.index)) - 8}
            y={PAD_TOP + 8}
          >
            {annotation.label.toUpperCase()}
          </text>
        </>
      ) : null}

      {series.map((s) => (
        <Series
          key={s.id}
          series={s}
          x={x}
          y={y}
          labelX={plotWidth + LABEL_GAP}
        />
      ))}

      {ticks.map((tick, index) => (
        <text
          className={classes.axis}
          key={tick.index}
          textAnchor={
            index === 0
              ? "start"
              : index === ticks.length - 1
                ? "end"
                : "middle"
          }
          x={Math.round(x(tick.index))}
          y={height - 4}
        >
          {tick.label.toUpperCase()}
        </text>
      ))}

      {fromLabel ? (
        <text className={classes.axis} x={0} y={height - 4}>
          {fromLabel.toUpperCase()}
        </text>
      ) : null}
      {toLabel ? (
        <text
          className={classes.axis}
          textAnchor="end"
          x={plotWidth}
          y={height - 4}
        >
          {toLabel.toUpperCase()}
        </text>
      ) : null}
    </svg>
  );
}

interface SeriesProps {
  series: StepSeries;
  x: (value: number) => number;
  y: (value: number) => number;
  labelX: number;
}

function Series({ series, x, y, labelX }: SeriesProps) {
  const points = series.values.map((value, index) => ({
    x: Math.round(x(index)),
    y: Math.round(y(value)),
  }));
  const last = points[points.length - 1];
  if (!last) return null;

  const split = series.emphasisFrom ?? points.length;
  const plain = points.slice(0, Math.min(split + 1, points.length));
  const emphasised = points.slice(split);
  const endTone = emphasised.length > 0 ? classes.red : toneClass(series.tone);

  return (
    <g>
      <path className={toneClass(series.tone)} d={stepPath(plain)} />
      {emphasised.length > 1 ? (
        <path className={classes.red} d={stepPath(emphasised)} />
      ) : null}
      <rect
        className={endTone}
        height={END_CELL}
        width={END_CELL}
        x={last.x - END_CELL / 2}
        y={last.y - END_CELL / 2}
      />
      {series.endLabel ? (
        <text className={classes.endLabel} x={labelX} y={last.y + 4}>
          {series.endLabel.toUpperCase()}
        </text>
      ) : null}
    </g>
  );
}

function DottedRule({ x1, x2, y }: { x1: number; x2: number; y: number }) {
  const cells = Math.floor((x2 - x1) / DOT_STEP);
  return (
    <g>
      {Array.from({ length: cells }, (_, index) => (
        <rect
          className={classes.rule}
          height={2}
          key={index}
          width={2}
          x={x1 + index * DOT_STEP}
          y={y}
        />
      ))}
    </g>
  );
}

function toneClass(tone: StepSeries["tone"]): string | undefined {
  return tone === "grey" ? classes.grey : classes.ink;
}

/** The plot's range with a little air, so no series touches an edge. */
function extent(series: StepSeries[]): [number, number] {
  const all = series.flatMap((s) => s.values);
  if (all.length === 0) return [0, 1];
  const min = Math.min(0, ...all);
  const max = Math.max(0, ...all);
  const pad = Math.max(2, (max - min) * 0.15);
  return [min - pad, max + pad];
}
