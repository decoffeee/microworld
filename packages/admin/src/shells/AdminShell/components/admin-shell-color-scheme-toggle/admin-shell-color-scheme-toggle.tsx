"use client";

import {
  Box,
  Menu,
  useComputedColorScheme,
  useMantineColorScheme,
} from "@peppermint/ui";
import { MoonIcon } from "@peppermint/ui/icons";

import type { AdminShellColorSchemeToggleProps } from "./admin-shell-color-scheme-toggle.types.js";

// Track and thumb dimensions, matching Mantine's `xs` switch. Intrinsic to the
// shape of the control, like the navbar widths — not spacing.
const TRACK_WIDTH = 28;
const TRACK_HEIGHT = 16;
const THUMB_SIZE = 12;
const THUMB_INSET = (TRACK_HEIGHT - THUMB_SIZE) / 2;

/**
 * The light/dark switch, as a row of the user menu.
 *
 * It sits with the account preferences rather than in the header because that
 * is what it is — a preference. The header is for where you are and what you
 * can do to the thing in front of you; a display setting competing for space
 * there costs a slot and says nothing about the page.
 *
 * The **row** is the control; the pill on the right is a picture of its state.
 * It is drawn rather than rendered as a `Switch` on purpose: a real switch is
 * an `<input>`, `Menu.Item` is a `<button>`, and an interactive input inside a
 * button is invalid content — the click lands on both, so the scheme toggles
 * twice and the row looks dead. Drawing the pill leaves one control, one tab
 * stop, one click.
 *
 * `role="menuitemcheckbox"` and `aria-checked` are what make the row announce
 * as a toggle, and `closeMenuOnClick={false}` lets the operator see the result
 * of the toggle they just made.
 *
 * Reads the *computed* scheme, not the stored preference, so the state shown is
 * what the operator is actually looking at when the preference is `"auto"`.
 * `getInitialValueInEffect` keeps the server and first client render identical.
 */
export function AdminShellColorSchemeToggle({
  label = "Dark mode",
}: AdminShellColorSchemeToggleProps) {
  const { setColorScheme } = useMantineColorScheme();
  const computed = useComputedColorScheme("light", {
    getInitialValueInEffect: true,
  });

  const isDark = computed === "dark";

  return (
    <Menu.Item
      aria-checked={isDark}
      closeMenuOnClick={false}
      leftSection={<MoonIcon size={14} />}
      rightSection={
        <Box
          aria-hidden
          style={{
            position: "relative",
            width: TRACK_WIDTH,
            height: TRACK_HEIGHT,
            // Theme tokens, not a literal: a theme that collapses its radius
            // scale squares the switch off along with everything else.
            borderRadius: "var(--mantine-radius-xl)",
            backgroundColor: isDark
              ? "var(--mantine-primary-color-filled)"
              : "var(--mantine-color-default-border)",
            transition: "background-color 150ms ease",
          }}
        >
          <Box
            style={{
              position: "absolute",
              top: THUMB_INSET,
              left: isDark
                ? TRACK_WIDTH - THUMB_SIZE - THUMB_INSET
                : THUMB_INSET,
              width: THUMB_SIZE,
              height: THUMB_SIZE,
              borderRadius: "var(--mantine-radius-xl)",
              backgroundColor: "var(--mantine-color-white)",
              transition: "left 150ms ease",
            }}
          />
        </Box>
      }
      role="menuitemcheckbox"
      onClick={() => setColorScheme(isDark ? "light" : "dark")}
    >
      {label}
    </Menu.Item>
  );
}
