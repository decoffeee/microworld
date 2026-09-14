"use client";

import { FormSection, ModuleErrorBoundary } from "@peppermint/admin";
import { Loader, Center, Stack, Text, Title } from "@peppermint/ui";

import { useSessionUser } from "@/modules/core/auth";

import {
  DEVICES_TITLE,
  MFA_TITLE,
  PASSWORD_TITLE,
  PROFILE_TITLE,
  SECURITY_HEADING,
  SECURITY_LEAD,
} from "./security.constants";
import { DevicesSection } from "./components/devices-section";
import { MfaSection } from "./components/mfa-section";
import { PasswordSection } from "./components/password-section";
import { ProfileCard } from "./components/profile-card";

/**
 * `/security` — your own account.
 *
 * **The question:** is my own account safe, and where am I signed in?
 *
 * Not account management. Everything here acts on **the caller** through the
 * self-service half of `authenticate` (`me`, `password/change`, `mfa/*`, own
 * `sessions/*`), which any signed-in user may reach. Managing *other* people is
 * `/accounts`, superadmin-only, and eleven different endpoints.
 *
 * ## A Settings page, and the order is by what it costs to get wrong
 *
 * `.claude/DESIGN.md` Part 5D. Four sections:
 *
 * 1. **Your details** — read-only, and first because *which account am I?* is
 *    the question everything below it is about.
 * 2. **Password** — the thing most people came for.
 * 3. **Two-factor sign-in** — the thing they should have come for.
 * 4. **Your devices** — the thing that answers *has somebody else got in?*
 *
 * Deliberately **not** ordered by risk descending. Layer 2's risk table is about
 * fields within a form; across sections the useful order is the operator's
 * likely intent, and a person who opens this page is far more often changing a
 * password than auditing a device list.
 *
 * ## Four independent surfaces, four independent failures
 *
 * Each section fetches or mutates on its own, and each renders its own loading
 * and failure state. A failed device list must not blank the password form —
 * they share nothing but a page, and on a flaky connection the difference
 * between "one section could not load" and "the page is broken" is the
 * difference between a usable screen and a reload.
 *
 * ## Why it is `[CUSTOM]` and not a shell
 *
 * There is no list with modal CRUD and no `DataTableShell` route, so neither
 * shell applies. `FormSection` from `@peppermint/admin` gives the grouping —
 * a real `<fieldset>`/`<legend>`, which is what makes four headings navigable
 * rather than four bold lines.
 *
 * ### Output contract
 *
 * Loading is a centred `Loader` until the session user is known — every section
 * needs it, so there is nothing to render around. Request-failed, empty and
 * pending-mutation are each section's own. Permission-denied is N/A: the gate
 * above means there is always a caller, and the caller is always allowed here.
 * Read-only is the profile card, stated in words.
 */
export function ModuleSecurity() {
  const user = useSessionUser();

  return (
    <ModuleErrorBoundary moduleName="Your account" resetKeys={[user?.id]}>
      <Stack gap="lg" maw={720} p="lg">
        <Stack gap={4}>
          <Title order={1} size="h3">
            {SECURITY_HEADING}
          </Title>
          <Text c="dimmed" size="sm">
            {SECURITY_LEAD}
          </Text>
        </Stack>

        {!user ? (
          <Center mih={200}>
            <Loader size="sm" type="dots" />
          </Center>
        ) : (
          // A larger gap than the fields inside each section carry — the seam
          // between groups is what makes density calm rather than cramped
          // (DESIGN.md Part 3: density within a group, air between them).
          <Stack gap="xl">
            <FormSection title={PROFILE_TITLE}>
              <ProfileCard user={user} />
            </FormSection>

            <FormSection title={PASSWORD_TITLE}>
              <PasswordSection />
            </FormSection>

            <FormSection title={MFA_TITLE}>
              <MfaSection user={user} />
            </FormSection>

            <FormSection title={DEVICES_TITLE}>
              <DevicesSection />
            </FormSection>
          </Stack>
        )}
      </Stack>
    </ModuleErrorBoundary>
  );
}

export default ModuleSecurity;
