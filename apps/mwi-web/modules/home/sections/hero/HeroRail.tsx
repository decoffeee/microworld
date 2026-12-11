"use client";

import type { CSSProperties, KeyboardEvent } from "react";

import { ActionIcon } from "@peppermint/ui";
import { PauseIcon, PlayIcon } from "@peppermint/ui/icons";

import styles from "./hero.module.css";
import { HERO } from "@/config/theme/tokens";

export interface HeroRailItem {
  id: string;
  name: string;
}

interface HeroRailProps {
  items: HeroRailItem[];
  active: number;
  /** The timer is running: not paused by the visitor, hover, or scroll. */
  playing: boolean;
  /** The visitor pressed pause; drives the toggle's icon and label. */
  userPaused: boolean;
  /** Hidden for visitors who prefer reduced motion: nothing auto-advances. */
  showToggle: boolean;
  onSelect: (index: number) => void;
  onNext: () => void;
  onPrevious: () => void;
  onToggle: () => void;
}

const numeral = (index: number) => String(index + 1).padStart(2, "0");

function segmentState(index: number, active: number) {
  if (index === active) return "active";
  return index < active ? "done" : "ahead";
}

/**
 * The hero's chapter rail: one hairline per slide. The active line fills as
 * its time runs out, and the fill itself is the timer — when the CSS animation
 * ends the hero advances, so pausing the animation pauses the rotation with
 * nothing to keep in sync. Hovering or focusing a chapter opens it to show
 * the product it holds.
 */
export function HeroRail({
  items,
  active,
  playing,
  userPaused,
  showToggle,
  onSelect,
  onNext,
  onPrevious,
  onToggle,
}: HeroRailProps) {
  const railStyle = {
    "--hero-slide-duration": `${HERO.slideSeconds}s`,
    "--hero-play-state": playing ? "running" : "paused",
  } as CSSProperties;

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === "ArrowRight") onNext();
    if (event.key === "ArrowLeft") onPrevious();
  };

  return (
    <div className={styles.rail} style={railStyle}>
      <div
        role="group"
        aria-label="Featured products"
        className={styles.segments}
        onKeyDown={handleKeyDown}
      >
        {items.map((item, index) => (
          <button
            key={item.id}
            type="button"
            className={styles.segment}
            data-state={segmentState(index, active)}
            aria-current={index === active ? "true" : undefined}
            aria-label={`Show ${item.name}, ${index + 1} of ${items.length}`}
            onClick={() => onSelect(index)}
          >
            <span className={styles.track}>
              <span
                className={styles.fill}
                onAnimationEnd={index === active ? onNext : undefined}
              />
            </span>
            <span className={styles.label} aria-hidden>
              <span className={styles.numeral}>{numeral(index)}</span>
              <span className={styles.name}>{item.name}</span>
            </span>
          </button>
        ))}
      </div>

      {showToggle && (
        <ActionIcon
          variant="transparent"
          c="white"
          size="lg"
          aria-label={userPaused ? "Play slideshow" : "Pause slideshow"}
          onClick={onToggle}
        >
          {userPaused ? (
            <PlayIcon weight="fill" />
          ) : (
            <PauseIcon weight="fill" />
          )}
        </ActionIcon>
      )}
    </div>
  );
}
