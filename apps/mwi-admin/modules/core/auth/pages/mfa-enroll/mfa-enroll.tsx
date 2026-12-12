"use client";

import { useRouter } from "next/navigation";

import { ModuleErrorBoundary } from "@peppermint/admin";
import { Center, Loader } from "@peppermint/ui";

import { MFA_ENROLL_HEADING, MFA_ENROLL_LEAD } from "../../auth.constants";
import { useSessionUser } from "../../auth.hooks";
import { AuthFrame, MfaSetupFlow } from "../../components";

/**
 * The forced MFA enrolment.
 *
 * **The question:** how do we prove it is you next time?
 *
 * Reached only by the gate, which sends anyone whose `mfa_enrollment_required`
 * is `true` here — a superadmin who has not yet enrolled. MFA is mandatory for
 * that tier and `disable` is refused for it.
 *
 * ## It no longer enrols on mount
 *
 * `mfa/enroll` needs the password since `authenticate` 1.7.0, so the flow
 * starts with a password step (`MfaSetupFlow`). The enrol call is still a
 * **mutation** — it creates a pending device and invalidates any earlier one,
 * which a re-fetching query would do silently.
 *
 * ## The gate opens only after the codes are saved
 *
 * `mfa/verify` clears the server's gate at once, but the session user is
 * re-read only after "I've saved them" — re-reading it earlier would let the
 * gate navigate away from ten codes that are never shown again.
 */
export function ModuleMfaEnroll() {
  const router = useRouter();
  const user = useSessionUser();

  return (
    <ModuleErrorBoundary moduleName="Two-factor setup">
      <AuthFrame
        allowSignOut
        description={MFA_ENROLL_LEAD}
        title={MFA_ENROLL_HEADING}
      >
        {user ? (
          <MfaSetupFlow
            isSuperadmin={user.authority_type === "superadmin"}
            onFinished={() => router.replace("/")}
            username={user.username}
          />
        ) : (
          <Center mih={220}>
            <Loader size="sm" type="dots" />
          </Center>
        )}
      </AuthFrame>
    </ModuleErrorBoundary>
  );
}

export default ModuleMfaEnroll;
