"use client";

import { motion, useReducedMotion } from "framer-motion";
import { MOTION } from "@/config/theme/tokens";
import styles from "./reveal.module.css";

interface RevealProps {
  children: React.ReactNode;
  /**
   * Position in a sequence. Each step adds `MOTION.stagger` to the delay so a
   * row of cards arrives one after another instead of all at once.
   */
  index?: number;
  /** Extra delay in seconds, on top of the staggered index delay. */
  delay?: number;
  className?: string;
}

/**
 * Fades its child in from `MOTION.rise` pixels below, the first time it
 * scrolls into view. Elements already on screen animate on mount, which is
 * what makes the page entry and the scroll reveal the same movement.
 *
 * Respects `prefers-reduced-motion`: those visitors get the finished state
 * with no transform at all.
 */
export function Reveal({
  children,
  index = 0,
  delay = 0,
  className,
}: RevealProps) {
  const reducedMotion = useReducedMotion();

  return (
    <motion.div
      className={className ? `${styles.reveal} ${className}` : styles.reveal}
      initial={reducedMotion ? false : { opacity: 0, y: MOTION.rise }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.1, margin: MOTION.viewportMargin }}
      transition={{
        duration: MOTION.duration,
        delay: delay + index * MOTION.stagger,
        ease: MOTION.ease,
      }}
    >
      {children}
    </motion.div>
  );
}
