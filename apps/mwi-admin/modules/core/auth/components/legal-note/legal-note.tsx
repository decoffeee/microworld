"use client";

import { Anchor, Text } from "@peppermint/ui";

import { APP_NAME, PRIVACY_HREF, TERMS_HREF } from "../../auth.constants";
import type { LegalRefProps } from "./legal-note.types";

/**
 * One named document, as a link if it exists and as a name if it does not.
 *
 * The second branch is the point. `TERMS_HREF` and `PRIVACY_HREF` are
 * `undefined` because the documents have not been written, and a notice that
 * links to a 404 is worse than one that does not link at all — it implies a
 * document exists and lets the first person who checks discover it does not.
 *
 * Naming them without linking them is still a truthful notice: it says what a
 * person is agreeing to. Setting the constant turns every occurrence into a link
 * at once, with nothing else to change.
 */
function LegalRef({ href, label }: LegalRefProps) {
  if (!href) {
    // Weight, not colour: this has to read as "a named thing" without reading as
    // "a thing you can click", and it sits on a dimmed line where a colour
    // change would be the only cue (.claude/DESIGN.md, Layer 4).
    return (
      <Text component="span" fw={700} inherit>
        {label}
      </Text>
    );
  }

  return (
    <Anchor href={href} inherit rel="noopener noreferrer" target="_blank">
      {label}
    </Anchor>
  );
}

/**
 * The agreement note under the door.
 *
 * Sign-in **is** the act of acceptance here — there is no checkbox, and that is
 * the right call rather than a shortcut: this is an internal admin console whose
 * accounts are issued by an administrator, not a public sign-up. A consent
 * checkbox in front of a person who has already been given credentials is
 * friction that protects nobody, and it would make the terms look negotiable at
 * the exact moment they are not.
 *
 * So the note states the consequence of the button rather than gating it, and it
 * sits below the fold of the form where a footnote belongs — visible, quiet, and
 * not competing with the one thing the page is for (§1.1).
 *
 * ### Output contract
 *
 * Every state is N/A. This renders two constants and no data.
 */
export function LegalNote() {
  return (
    <Text inherit>
      By signing in you agree to {APP_NAME}&rsquo;s{" "}
      <LegalRef href={TERMS_HREF} label="Terms of Service" /> and{" "}
      <LegalRef href={PRIVACY_HREF} label="Privacy Notice" />.
    </Text>
  );
}
