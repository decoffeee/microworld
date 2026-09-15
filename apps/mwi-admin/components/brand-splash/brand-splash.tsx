import { Box, Center, Stack, Text, VisuallyHidden } from "@peppermint/ui";

import { ADMIN_SURFACE } from "@/config/theme";

import { MicroworldMark } from "../microworld-mark";
import classes from "./brand-splash.module.css";
import type { BrandSplashProps } from "./brand-splash.types";

/** Larger than any other instance of the mark — it is the only thing on screen. */
const MARK_SIZE = 44;

/**
 * The screen the admin shows before it can show anything.
 *
 * The product name, centred, fading in and out. Nothing else: no spinner, no
 * percentage, no "please wait". Whatever is happening behind this — a session check, a
 * redirect, a route resolving — resolves in well under a second on the common
 * path, and a screen that explains itself is a screen that draws attention to a
 * wait nobody would otherwise have noticed.
 *
 * ## The ground is the admin's own
 *
 * `ADMIN_SURFACE`, not a hard-coded fill. The point of a splash is that
 * nothing visibly *happens* between it and the app: painting one colour here
 * and the app's ground a frame later turns a seamless start into a flash.
 * Blank means no content, not no surface.
 *
 * ## Why it is not a Client Component
 *
 * No hooks and no handlers, including for reduced motion — that lives in the
 * stylesheet's media query. So this renders on the server as happily as it does
 * inside the client-side auth gate, which is what lets `app/(admin)/loading.tsx`
 * hand it straight to Next as a Suspense fallback.
 *
 * ### Output contract
 *
 * This *is* a loading state. Every other state is N/A: it reads nothing, owns no
 * record, and has no failure of its own — whatever it is waiting for owns that.
 */
export function BrandSplash({ label = "Loading" }: BrandSplashProps) {
  return (
    <Center bg={ADMIN_SURFACE} component="section" mih="100dvh" role="status">
      <Stack align="center" className={classes.lockup} gap="sm">
        <Box c="var(--mantine-primary-color-filled)" style={{ lineHeight: 0 }}>
          <MicroworldMark size={MARK_SIZE} />
        </Box>

        {/* `fz="xl"` — the token, not `rem(20)`. They render the same 20px, but
            `rem()` is a *function* exported from a `"use client"` module, and
            calling one of those on the server yields a client-reference proxy
            rather than a value. That is a build failure, not a subtle bug, and it
            is exactly what would have stopped this component being usable as a
            `loading.tsx`. Components from that package may be rendered here;
            helpers may not be read. */}
        <Text fw={700} fz="xl" lh={1}>
          Microworld
        </Text>
      </Stack>

      {/* The only words on the screen that are not the product's name, and they
          are for the people who cannot see it. */}
      <VisuallyHidden>{label}</VisuallyHidden>
    </Center>
  );
}
