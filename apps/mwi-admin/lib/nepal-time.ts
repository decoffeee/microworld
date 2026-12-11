/**
 * Nepal wall time ↔ the wire.
 *
 * `content` and `promotions` read a datetime sent **without** an offset as
 * Nepal time, everything else as UTC (`_conventions.md`). So this app never
 * sends one without an offset: windows are picked as Nepal wall time and sent
 * with an explicit `+05:45`, whatever zone the operator's browser is in.
 *
 * Mantine 9's `DateTimePicker` works in plain strings — `YYYY-MM-DD HH:mm:ss`,
 * no zone — which is exactly a wall time, so these two functions are the whole
 * conversion. Nepal has no daylight saving, so a fixed offset is exact.
 */

const NEPAL_OFFSET_MINUTES = 5 * 60 + 45;

/** `2026-12-10 18:00:00` (Nepal) → `2026-12-10T18:00:00+05:45`. */
export function fromNepalWallTime(wall: string): string {
  const [date, time = "00:00:00"] = wall.trim().split(/[ T]/);
  const seconds = time.length === 5 ? `${time}:00` : time;
  return `${date}T${seconds}+05:45`;
}

/**
 * Any ISO instant → `YYYY-MM-DD HH:mm:ss` on the Nepal clock. An unparseable
 * string gives `""` rather than throwing during render.
 */
export function toNepalWallTime(iso: string): string {
  const instant = Date.parse(iso);
  if (Number.isNaN(instant)) return "";
  const shifted = new Date(instant + NEPAL_OFFSET_MINUTES * 60_000);
  return shifted.toISOString().slice(0, 19).replace("T", " ");
}

/** A nullable instant → a nullable wall time, for form initial values. */
export function toNepalWallTimeOrNull(iso: string | null | undefined) {
  return iso ? toNepalWallTime(iso) : null;
}

/** A nullable wall time → a nullable wire value (`null` clears a window end). */
export function fromNepalWallTimeOrNull(wall: string | null | undefined) {
  return wall ? fromNepalWallTime(wall) : null;
}
