import { SIGN_IN_REFUSAL } from "./auth.constants";
import type {
  AccountSession,
  PasswordChangeValues,
  SessionUser,
  SignInResult,
  SignInValues,
} from "./auth.types";

/**
 * Dummy data for the auth module.
 *
 * Delete this file when `/api/v1/auth/` is wired; `auth.api.ts` is the only
 * thing that imports it.
 *
 * Two accounts, because the forced-renewal branch is otherwise unreachable and
 * would ship untested:
 *
 * - `r.shrestha` / `gunaso` — an ordinary staff sign-in
 * - `new.operator` / `gunaso` — carries `mustChangePassword`, so signing in
 *   lands on the renewal screen instead of the dashboard
 *
 * Any other username or password is refused with the one generic sentence, the
 * same way the real endpoint does.
 */

const OPERATOR: SessionUser = {
  id: "usr-1",
  username: "r.shrestha",
  email: "r.shrestha@moha.gov.np",
  fullName: "Rita Shrestha",
  status: "active",
  isStaff: true,
  isSuperuser: false,
  mustChangePassword: false,
  lastLogin: "2026-08-05T09:12:00Z",
};

const NEW_OPERATOR: SessionUser = {
  id: "usr-2",
  username: "new.operator",
  email: "new.operator@moha.gov.np",
  fullName: "Bikash Thapa",
  status: "active",
  isStaff: true,
  isSuperuser: false,
  mustChangePassword: true,
  lastLogin: null,
};

const ACCOUNTS: Array<{ password: string; user: SessionUser }> = [
  { password: "gunaso", user: OPERATOR },
  { password: "gunaso", user: NEW_OPERATOR },
];

export class AuthRefusedError extends Error {
  constructor() {
    super(SIGN_IN_REFUSAL);
    this.name = "AuthRefusedError";
  }
}

export function signInFixture({
  username,
  password,
}: SignInValues): SignInResult {
  const match = ACCOUNTS.find(
    (account) =>
      account.user.username === username.trim().toLowerCase() &&
      account.password === password,
  );

  if (!match) throw new AuthRefusedError();

  return {
    accessToken: `fixture-access-${match.user.id}`,
    refreshToken: `fixture-refresh-${match.user.id}`,
    user: match.user,
  };
}

/**
 * The renewal succeeds for any input the form let through.
 *
 * The real endpoint also rejects a new password equal to the current one; that
 * is a server rule and the fixture does not simulate it, because a fixture that
 * invents refusals teaches the UI to handle failures the API does not produce.
 */
export function changePasswordFixture(values: PasswordChangeValues): {
  user: SessionUser;
} {
  void values;
  return { user: { ...OPERATOR, mustChangePassword: false } };
}

export function meFixture(): SessionUser {
  return OPERATOR;
}

/**
 * Five sessions, which is the cap — so the settings page shows the limit as a
 * lived fact rather than as a sentence nobody can verify.
 */
export function listSessionsFixture(): AccountSession[] {
  return [
    {
      id: "ses-1",
      device: "Chrome 141 · Windows 11",
      ipAddress: "202.51.74.18",
      signedInAt: "Today, 09:12",
      lastActiveAt: "Just now",
      isCurrent: true,
      hasRefreshed: true,
    },
    {
      id: "ses-2",
      device: "Firefox 133 · Windows 11",
      ipAddress: "202.51.74.18",
      signedInAt: "Yesterday, 16:04",
      lastActiveAt: "Yesterday, 17:41",
      isCurrent: false,
      hasRefreshed: true,
    },
    {
      id: "ses-3",
      device: "Chrome 141 · Android 15",
      ipAddress: "27.34.19.204",
      signedInAt: "2 days ago, 11:20",
      lastActiveAt: "2 days ago, 12:02",
      isCurrent: false,
      hasRefreshed: false,
    },
    {
      id: "ses-4",
      device: "Edge 141 · Windows 10",
      ipAddress: "202.51.74.32",
      signedInAt: "4 days ago, 08:55",
      lastActiveAt: "4 days ago, 15:10",
      isCurrent: false,
      hasRefreshed: true,
    },
    {
      id: "ses-5",
      device: "Safari 19 · macOS 15",
      ipAddress: "110.44.121.7",
      signedInAt: "6 days ago, 13:37",
      lastActiveAt: "6 days ago, 14:02",
      isCurrent: false,
      hasRefreshed: false,
    },
  ];
}
