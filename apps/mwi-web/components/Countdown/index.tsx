"use client";

import { Text } from "@mantine/core";
import { useEffect, useState } from "react";
import { SALE } from "@/config/theme/tokens";

interface CountdownProps {
  /** When the deal closes — anything `new Date()` accepts (ISO string, epoch ms). */
  endsAt: string | number | Date;
  /** Text before the clock, e.g. "Deal ends in". */
  label?: string;
  size?: string;
  /** Rendered instead of the clock once the deadline has passed. */
  expiredLabel?: string;
}

const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;

function pad(value: number) {
  return String(value).padStart(2, "0");
}

/** "2d 14h 33m 12s" once past a day, "14:33:12" inside the last day. */
function format(remaining: number) {
  const days = Math.floor(remaining / DAY);
  const hours = Math.floor((remaining % DAY) / HOUR);
  const minutes = Math.floor((remaining % HOUR) / (60 * 1000));
  const seconds = Math.floor((remaining % (60 * 1000)) / 1000);

  if (days > 0) return `${days}d ${hours}h ${minutes}m ${seconds}s`;

  return `${pad(hours)}:${pad(minutes)}:${pad(seconds)}`;
}

/**
 * Live "deal ends in ..." clock.
 *
 * The remaining time is only computed after mount: the server and the browser
 * would otherwise render two different seconds and React would flag the
 * mismatch. Until then the row renders nothing, so it never flashes a wrong
 * time or shifts the layout twice.
 */
export function Countdown({
  endsAt,
  label = "Deal ends in",
  size = "xs",
  expiredLabel = "Deal ended",
}: CountdownProps) {
  const deadline = new Date(endsAt).getTime();
  const [remaining, setRemaining] = useState<number | null>(null);

  useEffect(() => {
    if (!Number.isFinite(deadline)) return;

    const tick = () => setRemaining(Math.max(0, deadline - Date.now()));

    tick();
    const id = setInterval(tick, 1000);

    return () => clearInterval(id);
  }, [deadline]);

  if (!Number.isFinite(deadline) || remaining === null) return null;

  return (
    <Text size={size} c={SALE.textColor} fw={600}>
      {remaining === 0
        ? expiredLabel
        : `${label} ${format(remaining)}`}
    </Text>
  );
}
