"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect } from "react";

import { createQueryKeys, useAppMutation } from "@peppermint/admin";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { useAuthStore } from "@/stores/authStore";

import {
  changePassword,
  confirmPasswordReset,
  disableMfa,
  enrollMfa,
  fetchBackupCodesStatus,
  fetchMe,
  fetchSessions,
  refreshSession,
  regenerateBackupCodes,
  requestPasswordReset,
  revokeSessions,
  signIn,
  signOut,
  updateMe,
  verifyMfa,
} from "./auth.api";
import {
  authErrorCode,
  DEVICE_LIMIT_REFUSAL,
  FORCE_PASSWORD_CHANGE_PATH,
  MFA_CODE_REFUSAL,
  MFA_ENROLL_PATH,
  MFA_LOCKED_REFUSAL,
  RATE_LIMIT_REFUSAL,
  RESET_TOKEN_INVALID,
  SIGN_IN_PATH,
  SIGN_IN_REFUSAL,
} from "./auth.constants";
import { describeThisDevice, readOrCreateDeviceId } from "./auth.storage";
import type {
  BackupCodesRegenerateValues,
  MfaDisableValues,
  PasswordChangeValues,
  ProfileValues,
  RevokeRequest,
  RevokeResult,
  SignInResult,
  SignInValues,
  User,
} from "./auth.types";
import { returnPathFromLocation } from "./auth.utils";

export const authKeys = createQueryKeys("auth");

/**
 * Where a session begins, and the only place that decides where it lands.
 *
 * There is exactly one place a session starts, so there is exactly one place to
 * get the forced gates wrong.
 *
 * ## The order is the contract's, not a preference
 *
 * §7: *"when a freshly provisioned superadmin has both `must_change_password`
 * and `mfa_enrollment_required` true, **do the password change first** (it
 * revokes sessions → re-login), then enroll MFA."*
 *
 * So password change is checked first. It has to be: it revokes every session,
 * which sends the person back through the door anyway — and after the re-login
 * the MFA flag is what remains.
 *
 * Both flags are read from `user`, never from the login response's top-level
 * copies. §4 says the pair always agree, so there is one copy and no screen can
 * branch on a stale one.
 */
function useSessionStart() {
  const router = useRouter();
  const setSession = useAuthStore((state) => state.signIn);

  return useCallback(
    (result: SignInResult) => {
      setSession(result);
      // A forced gate always wins; otherwise go back to the page a lost session
      // interrupted, if the sign-in URL carries one.
      const landing = landingFor(result.user);
      router.replace(
        landing === "/" ? (returnPathFromLocation() ?? landing) : landing,
      );
    },
    [router, setSession],
  );
}

/** The route a user belongs on, given the two forced flags. */
export function landingFor(user: User): string {
  if (user.must_change_password) return FORCE_PASSWORD_CHANGE_PATH;
  if (user.mfa_enrollment_required) return MFA_ENROLL_PATH;
  return "/";
}

/**
 * Sign in, and land wherever the account's flags say.
 *
 * `device_id` is read here rather than in the form, because it is a property of
 * the *browser* and not something anybody types. Generated once and persisted —
 * **losing it burns one of three device slots** (`auth.storage.ts`).
 *
 * No success notification: the screen changes, which is the feedback. A toast
 * saying "signed in" over a page that visibly just signed you in is noise
 * (`.claude/DESIGN.md` §1.7).
 *
 * ## The one mutation in this app that is not `useAppMutation`
 *
 * `useAppMutation` notifies on **every** rejection — `usage-doc` is explicit
 * that *"there is no silent-error mode"*, because swallowing an error is an
 * anti-pattern here. That is the right default, and it is wrong for this one
 * call, because one of this endpoint's rejections **is not a failure**:
 *
 * `AUTH_MFA_REQUIRED` (401) means *the password was correct and the account has
 * MFA on* — a protocol step, not an error. §3 documents it as the expected
 * second half of a two-step login. A red toast reading like a failure, while the
 * screen quietly reveals a code field, tells the operator they got something
 * wrong when they did not.
 *
 * There is no `errorMessage` that fixes it: the notification is red and it
 * appears. So this hook uses `useMutation` directly and the screen owns every
 * message inline, under the button, in one `role="alert"` slot — which is where
 * the design puts the refusal anyway. It is still React Query and still a
 * mutation; it simply declines a notification layer that cannot express
 * "this is fine".
 *
 * `signInRefusalFor` below is the message table, so no screen invents one.
 */
export function useSignIn() {
  const startSession = useSessionStart();

  return useMutation({
    mutationFn: (values: SignInValues) =>
      signIn(values, {
        id: readOrCreateDeviceId(),
        name: describeThisDevice(),
      }),
    onSuccess: startSession,
  });
}

/**
 * What the door says for a given rejection — the whole table, in one place.
 *
 * Three outcomes, and the reasoning for each is a security property rather than
 * a copy preference:
 *
 * - **`AUTH_MFA_REQUIRED` → `undefined`.** Not a refusal. The screen reveals the
 *   code field and says nothing, because nothing went wrong.
 * - **`AUTH_DEVICE_LIMIT_REACHED` → its own sentence.** This 409 means the
 *   password was *correct*, so naming the real problem reveals nothing about
 *   whether the account exists — and the two ways out are not guessable.
 * - **`AUTH_MFA_INVALID` → its own sentence.** Same reasoning: the password
 *   already passed. And the code is replay-protected, which is the part nobody
 *   works out on their own.
 * - **Everything else → the one uniform refusal.** Wrong password, unknown
 *   username, a blocked account and a lockout are indistinguishable by contract
 *   (§7) and must stay that way here: distinguishing them enumerates real
 *   accounts for free, with no successful sign-in required.
 */
export function signInRefusalFor(error: unknown): string | undefined {
  switch (authErrorCode(error)) {
    case "AUTH_MFA_REQUIRED":
      return undefined;
    case "AUTH_DEVICE_LIMIT_REACHED":
      return DEVICE_LIMIT_REFUSAL;
    case "AUTH_MFA_INVALID":
      return MFA_CODE_REFUSAL;
    case "AUTH_MFA_LOCKED":
      return MFA_LOCKED_REFUSAL;
    case "RATE_LIMIT_EXCEEDED":
      return RATE_LIMIT_REFUSAL;
    default:
      return SIGN_IN_REFUSAL;
  }
}

/** True when the server is asking for a code rather than refusing the login. */
export function isMfaRequired(error: unknown): boolean {
  return authErrorCode(error) === "AUTH_MFA_REQUIRED";
}

/**
 * The boot-time session restore — one attempt, then never again.
 *
 * ## What it is
 *
 * In production the refresh credential is a `Secure; HttpOnly` cookie the
 * browser sends automatically. So on a cold load the app can ask *"is there a
 * session?"* without ever having held a secret: one `POST /auth/refresh/`, then
 * a `GET /auth/me/` to learn who it belongs to and which gate applies.
 *
 * ## Why it lives in a hook and not the store
 *
 * It needs the router and the query client, and it must run **once per mount of
 * the gate** — not once per store subscription. The `restore === "idle"` guard
 * is what makes it once: `beginRestore()` moves the state before the request
 * goes out, so a re-render mid-flight does not fire a second one.
 *
 * ## This is not `useEffect` fetching
 *
 * The repo's rule — *"all server state goes through React Query; no fetching in
 * `useEffect`"* — is about **data**, and this is not data: it is a one-shot
 * side-effecting probe whose only output is a store write and possibly a
 * redirect. There is nothing to cache, nothing to invalidate, and no component
 * subscribes to its result. A `useQuery` here would need `enabled`, a
 * `staleTime` of `Infinity`, and an effect anyway to act on the answer — three
 * pieces of configuration to describe something that happens once.
 *
 * ## It never signs anybody out
 *
 * A failure only settles the state. The gate then does exactly what it did
 * before the restore existed. In development the credential comes back in the
 * response body rather than a cookie, so this always fails and a reload signs
 * you out — which is the contract's difference between the environments, not
 * ours.
 */
export function useSessionRestore(): void {
  const restore = useAuthStore((state) => state.restore);

  useEffect(() => {
    if (restore !== "idle") return;

    const store = useAuthStore.getState();

    // Already signed in — a soft navigation into the gate, not a cold load.
    if (store.accessToken) {
      store.settleRestore();
      return;
    }

    store.beginRestore();

    // **No cancellation, on purpose.** `beginRestore` changes `restore`, which
    // re-runs this effect — a cleanup flag would discard the in-flight answer,
    // `settleRestore` would never run, and the gate would sit on the splash
    // forever. The store is the guard instead: a session established while
    // this was in flight is never overwritten, and settling is idempotent.
    void refreshSession()
      .then((result) => {
        const current = useAuthStore.getState();
        if (result && !current.accessToken) current.signIn(result);
      })
      .finally(() => useAuthStore.getState().settleRestore());
  }, [restore]);
}

/**
 * The signed-in user.
 *
 * Reads the store first — the sign-in response and the restore both carried the
 * full `User`, and §4 says `login` and `me` return the identical object — and
 * only queries when the store is empty. Enabled off the access token so a
 * signed-out app never fires it.
 */
export function useSessionUser(): User | null {
  const user = useAuthStore((state) => state.user);
  const accessToken = useAuthStore((state) => state.accessToken);

  const query = useQuery({
    queryKey: authKeys.detail("me"),
    queryFn: fetchMe,
    enabled: Boolean(accessToken) && !user,
  });

  return user ?? query.data ?? null;
}

/**
 * Sign out.
 *
 * The local session is cleared **whether or not the server call succeeds**. A
 * failed logout that leaves somebody apparently signed in is the worse of the
 * two failures.
 *
 * The query cache is cleared too — not merely invalidated. Every cached page of
 * orders, customers and audit events belonged to that session, and leaving them
 * in memory for the next person to sign in on this browser is a data leak with
 * no upside.
 */
export function useSignOut() {
  const router = useRouter();
  const clear = useAuthStore((state) => state.signOut);
  const queryClient = useQueryClient();

  return useCallback(async () => {
    try {
      await signOut();
    } finally {
      clear();
      queryClient.clear();
      router.replace(SIGN_IN_PATH);
    }
  }, [clear, queryClient, router]);
}

/**
 * Change my own password.
 *
 * **Success means the session is gone** (§7), so this clears locally and sends
 * the person to the door. It does not invalidate `me` — there is nobody left to
 * read it.
 *
 * Callers handle `AUTH_PASSWORD_INCORRECT` and `AUTH_PASSWORD_WEAK` inline;
 * `details.new_password` is rendered verbatim because the messages are Django
 * validator strings the contract does not enumerate.
 */
export function useChangePassword() {
  const router = useRouter();
  const clear = useAuthStore((state) => state.signOut);
  const queryClient = useQueryClient();

  return useAppMutation({
    mutationFn: (values: PasswordChangeValues) => changePassword(values),
    // The success toast is not decoration here — it is the only explanation the
    // operator gets. Success redirects to the door, so without it they land on
    // a sign-in form and reasonably conclude the change failed.
    successMessage: "Password changed. Sign in again with the new one.",
    // A short sentence per code, so the notification and the field-level
    // messages carry different information rather than the same thing twice:
    // this says *what went wrong*, `details.new_password` says *which rules*.
    errorMessage: (error) => {
      switch (authErrorCode(error)) {
        case "AUTH_PASSWORD_INCORRECT":
          return "That is not your current password.";
        case "RATE_LIMIT_EXCEEDED":
          return RATE_LIMIT_REFUSAL;
        default:
          return "That password was not accepted.";
      }
    },
    onSuccess: () => {
      clear();
      queryClient.clear();
      router.replace(SIGN_IN_PATH);
    },
  });
}

/**
 * Start MFA enrollment — the call that returns the secret **once**.
 *
 * A mutation and not a query, deliberately. It is a `POST` with a side effect
 * (it creates a pending TOTP device and **invalidates any previous pending
 * one**), and a cached query would be re-fetched on a remount, silently
 * generating a second secret while the first QR is still on screen.
 */
export function useMfaEnroll() {
  return useAppMutation({
    mutationFn: (currentPassword: string) => enrollMfa(currentPassword),
    errorMessage: mfaPasswordRefusalFor,
  });
}

/**
 * Confirms the authenticator and returns the ten backup codes.
 *
 * **It does not update the session user.** On the forced gate, a user whose
 * `mfa_enrollment_required` clears is let through at once — before the codes
 * have been saved. `useFinishMfaSetup` does that, after "I've saved them".
 */
export function useMfaVerify() {
  return useAppMutation({
    mutationFn: (code: string) => verifyMfa(code),
    errorMessage: mfaCodeRefusalFor,
  });
}

/** After the codes are saved: re-read `me` so the gate and `/security` move on. */
export function useFinishMfaSetup() {
  const queryClient = useQueryClient();
  const setUser = useAuthStore((state) => state.setUser);

  return useCallback(async () => {
    const user = await fetchMe();
    setUser(user);
    await queryClient.invalidateQueries({ queryKey: authKeys.all });
  }, [queryClient, setUser]);
}

export function useMfaDisable() {
  const router = useRouter();
  const clear = useAuthStore((state) => state.signOut);
  const queryClient = useQueryClient();

  return useAppMutation({
    mutationFn: (values: MfaDisableValues) => disableMfa(values),
    // As with the password change: success ends the session, so this sentence is
    // what the operator reads on the door.
    successMessage: "Two-factor sign-in is off. Sign in again to continue.",
    errorMessage: (error) => {
      switch (authErrorCode(error)) {
        case "AUTH_PASSWORD_INCORRECT":
          return "That is not your current password.";
        case "AUTH_MFA_INVALID":
          return MFA_CODE_REFUSAL;
        case "AUTH_MFA_LOCKED":
          return MFA_LOCKED_REFUSAL;
        case "RATE_LIMIT_EXCEEDED":
          return RATE_LIMIT_REFUSAL;
        case "AUTH_MFA_MANDATORY":
          // Should be unreachable: the control is hidden for a superadmin.
          return "Two-factor sign-in is required for the owner's account.";
        default:
          return "Two-factor sign-in could not be turned off.";
      }
    },
    onSuccess: () => {
      clear();
      queryClient.clear();
      router.replace(SIGN_IN_PATH);
    },
  });
}

/**
 * My active devices.
 *
 * **Unpaginated and active-only** — at most three rows, so there is nothing to
 * page and no history to show.
 */
export function useSessions() {
  const accessToken = useAuthStore((state) => state.accessToken);

  return useQuery({
    queryKey: authKeys.list({ scope: "own-sessions" }),
    queryFn: fetchSessions,
    enabled: Boolean(accessToken),
  });
}

/**
 * Revoke one device, every other device, or all of them.
 *
 * The caller passes the body; `RevokeRequest` documents the three modes. A
 * revoke that **included the current session** ends it — the mutation cannot
 * tell from the `{ revoked }` count, so the screen says which mode it asked for
 * and handles the sign-out itself.
 */
export function useRevokeSessions() {
  return useAppMutation({
    mutationFn: (body: RevokeRequest) => revokeSessions(body),
    successMessage: (result: RevokeResult) =>
      result.revoked === 1
        ? "Signed out on that device."
        : `Signed out on ${result.revoked} devices.`,
    errorMessage: (error) =>
      authErrorCode(error) === "AUTH_SESSION_NOT_FOUND"
        ? "That device is already signed out."
        : "Could not sign that device out.",
    invalidateKeys: [authKeys.list({ scope: "own-sessions" })],
  });
}

// ─── Refusals shared by the password- and code-checking calls ────────────────

/** `mfa/enroll` — the password step. */
export function mfaPasswordRefusalFor(error: unknown): string {
  switch (authErrorCode(error)) {
    case "AUTH_PASSWORD_INCORRECT":
      return "That is not your current password.";
    case "AUTH_MFA_ALREADY_ENROLLED":
      return "Two-factor sign-in is already on for this account.";
    case "RATE_LIMIT_EXCEEDED":
      return RATE_LIMIT_REFUSAL;
    default:
      return "Could not start two-factor setup.";
  }
}

/** `mfa/verify` and backup-codes `POST` — the code step. */
export function mfaCodeRefusalFor(error: unknown): string {
  switch (authErrorCode(error)) {
    case "AUTH_MFA_INVALID":
      return MFA_CODE_REFUSAL;
    case "AUTH_PASSWORD_INCORRECT":
      return "That is not your current password.";
    case "AUTH_MFA_LOCKED":
      return MFA_LOCKED_REFUSAL;
    case "AUTH_MFA_NOT_ENROLLED":
      return "Setup expired. Start again from the password step.";
    case "RATE_LIMIT_EXCEEDED":
      return RATE_LIMIT_REFUSAL;
    default:
      return "That did not go through. Nothing was changed.";
  }
}

// ─── Backup codes ────────────────────────────────────────────────────────────

export function useBackupCodesStatus(enabled: boolean) {
  return useQuery({
    queryKey: authKeys.detail("backup-codes"),
    queryFn: fetchBackupCodesStatus,
    enabled,
  });
}

export function useRegenerateBackupCodes() {
  return useAppMutation({
    mutationFn: (values: BackupCodesRegenerateValues) =>
      regenerateBackupCodes(values),
    errorMessage: mfaCodeRefusalFor,
    invalidateKeys: [authKeys.detail("backup-codes")],
  });
}

// ─── Own profile ─────────────────────────────────────────────────────────────

/** `PATCH me`, then re-render from the returned `User`. */
export function useUpdateMe() {
  const setUser = useAuthStore((state) => state.setUser);
  const queryClient = useQueryClient();

  return useAppMutation({
    mutationFn: (values: ProfileValues) => updateMe(values),
    successMessage: "Your details are saved.",
    errorMessage: (error) =>
      authErrorCode(error) === "RATE_LIMIT_EXCEEDED"
        ? RATE_LIMIT_REFUSAL
        : "Your details could not be saved.",
    onSuccess: (user) => {
      setUser(user);
      queryClient.setQueryData(authKeys.detail("me"), user);
    },
  });
}

// ─── Forgot password (signed out) ────────────────────────────────────────────

/**
 * Always answers with the same sentence (`RESET_REQUEST_SENT`), shown by the
 * caller on success — the server never says whether the account exists. Only a
 * rate limit is worth telling apart.
 */
export function useRequestPasswordReset() {
  return useMutation({
    mutationFn: (identifier: string) => requestPasswordReset(identifier),
  });
}

export function useConfirmPasswordReset() {
  return useMutation({
    mutationFn: (input: { token: string; newPassword: string }) =>
      confirmPasswordReset(input.token, input.newPassword),
  });
}

/** The sentence for a refused reset confirm; `null` for a field-level refusal. */
export function resetConfirmRefusalFor(error: unknown): string | null {
  switch (authErrorCode(error)) {
    case "AUTH_TOKEN_INVALID":
      return RESET_TOKEN_INVALID;
    case "AUTH_PASSWORD_WEAK":
      return null;
    case "RATE_LIMIT_EXCEEDED":
      return RATE_LIMIT_REFUSAL;
    default:
      return "The password was not changed. Try again.";
  }
}
