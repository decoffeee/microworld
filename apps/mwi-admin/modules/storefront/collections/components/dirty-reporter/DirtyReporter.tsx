"use client";

import { useEffect } from "react";

import { useFormControls } from "@peppermint/admin";

import { useUnsavedSections } from "../../collections.context";
import type { DirtyReporterProps } from "./DirtyReporter.types";

/**
 * Tells the page whether the surrounding form has unsaved edits. Renders
 * nothing — the same shape as `FormErrorBridge`. Clears its entry on unmount,
 * so a remount after a save never leaves a stale "unsaved".
 */
export function DirtyReporter({ section }: DirtyReporterProps) {
  const { isDirty } = useFormControls();
  const { report } = useUnsavedSections();

  useEffect(() => {
    report(section, isDirty);
  }, [isDirty, report, section]);

  useEffect(() => () => report(section, false), [report, section]);

  return null;
}
