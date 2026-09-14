"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { INTRO, MOTION } from "@/config/theme/tokens";

const BRAND = "microworld";
const TAGLINE = "your tech arsenal";

/**
 * The intro type is small, so it rises a shorter distance than the page
 * reveals do — `MOTION.rise` would read as a jump at this size.
 */
const INTRO_RISE = 8;

/**
 * Full-page black intro: the brand fades up on its own, the tagline joins it a
 * beat later, then the whole plate fades away and unmounts.
 *
 * It renders on the server too, so the page never flashes its content before
 * the intro covers it. Scrolling is locked for the ~2.4s it is on screen.
 */
export function Intro() {
  const [visible, setVisible] = useState(true);
  const reducedMotion = useReducedMotion();

  useEffect(() => {
    if (!visible) return;

    const { body, documentElement } = document;
    const previousOverflow = body.style.overflow;
    body.style.overflow = "hidden";
    /* The intro is the top of the page, so make sure that is what it covers —
       browsers restore the previous scroll position on reload. */
    documentElement.scrollTop = 0;

    const timeout = window.setTimeout(
      () => setVisible(false),
      (INTRO.exitAt + INTRO.exitDuration) * 1000,
    );

    return () => {
      window.clearTimeout(timeout);
      body.style.overflow = previousOverflow;
    };
  }, [visible]);

  const rise = reducedMotion ? 0 : INTRO_RISE;

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          key="intro"
          aria-hidden
          initial={{ opacity: 1 }}
          animate={{ opacity: 0 }}
          transition={{
            duration: INTRO.exitDuration,
            delay: INTRO.exitAt,
            ease: MOTION.ease,
          }}
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 1000,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "var(--mantine-spacing-md)",
            background: "#000",
            pointerEvents: "none",
          }}
        >
          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              alignItems: "baseline",
              justifyContent: "center",
              gap: "0.4em",
              color: "var(--mantine-color-white)",
              fontFamily: "var(--font-heading)",
              fontSize: "var(--mantine-font-size-xs)",
              fontWeight: 500,
              lineHeight: 1.1,
            }}
          >
            <motion.span
              initial={{ opacity: 0, y: rise }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: INTRO.brandDuration, ease: MOTION.ease }}
            >
              {BRAND}
            </motion.span>

            <motion.span
              initial={{ opacity: 0, y: rise }}
              animate={{ opacity: 1, y: 0 }}
              transition={{
                duration: INTRO.tagDuration,
                delay: INTRO.tagDelay,
                ease: MOTION.ease,
              }}
            >
              <span style={{ opacity: 0.4 }}>|</span> {TAGLINE}
            </motion.span>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
