"use client";

import {
  ActionIcon,
  useComputedColorScheme,
  useMantineColorScheme,
} from "@peppermint/ui";
import { MoonIcon, SunIcon } from "@peppermint/ui/icons";

import type { ColorSchemeToggleProps } from "./color-scheme-toggle.types";

/**
 * Light and dark, for a signed-out person.
 *
 * `AdminShell` already carries a toggle, but it is a `Menu.Item` inside the
 * account menu — a preference filed with the other preferences, which is the
 * right place for it once there *is* an account. Before sign-in there is no
 * menu, no account, and no way to reach it, so the door needs its own control
 * rather than a share of that one.
 *
 * ## Why it shows the destination, not the state
 *
 * The icon is the sun in dark mode and the moon in light — what pressing it
 * gives you, not what you are already looking at. A button is a lever, and a
 * lever labelled with the current state reads as a status badge you cannot act
 * on (.claude/DESIGN.md §1.9). The `aria-label` says the same thing in words,
 * and changes with it, so the control is never announced as "dark mode" while
 * meaning "switch to light".
 *
 * ## Why the computed scheme
 *
 * `useComputedColorScheme` resolves `"auto"` to whatever the operating system
 * actually produced, so the icon describes the screen rather than the stored
 * preference. `getInitialValueInEffect` keeps the server render and the first
 * client render identical — without it, a person whose OS is dark gets a
 * hydration mismatch on a page that is prerendered static.
 *
 * ### Output contract
 *
 * Every state is N/A. It reads no data, owns no record, and calls no API; the
 * one thing it changes is applied locally and instantly, so there is no pending
 * or failed state to have.
 */
export function ColorSchemeToggle({ size = "md" }: ColorSchemeToggleProps) {
  const { setColorScheme } = useMantineColorScheme();
  const computed = useComputedColorScheme("light", {
    getInitialValueInEffect: true,
  });

  const isDark = computed === "dark";

  return (
    <ActionIcon
      aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"}
      color="gray"
      onClick={() => setColorScheme(isDark ? "light" : "dark")}
      size={size === "md" ? "lg" : "md"}
      variant="subtle"
    >
      {isDark ? <SunIcon size={18} /> : <MoonIcon size={18} />}
    </ActionIcon>
  );
}
