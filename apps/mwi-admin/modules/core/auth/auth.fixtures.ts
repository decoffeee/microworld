import { AUTH_ERROR } from "./auth.constants";
import type { DeviceIdentity } from "./auth.api";
import type {
  MfaDisableValues,
  MfaEnrollment,
  PasswordChangeValues,
  RevokeRequest,
  RevokeResult,
  Session,
  SignInResult,
  SignInValues,
  User,
} from "./auth.types";

/**
 * The stand-in for the `authenticate` backend.
 *
 * There is no reachable server yet, so this file **is** the server. It is
 * deliberately the only file in the module that knows the data is fabricated —
 * `auth.api.ts` above it has the real signatures, and nothing above *that* knows
 * at all. **Delete this file in the same commit that swaps those bodies**
 * (Phase 10), along with the demo-credential line on the sign-in screen.
 *
 * ## What it models, and why that is worth the effort
 *
 * Not "accept anything". Every error path the screens have to handle is
 * reachable here, because a path nobody can exercise is a path nobody has seen:
 *
 * | Exercise | How |
 * | --- | --- |
 * | `AUTH_CREDENTIALS_INVALID` | any wrong credential |
 * | `AUTH_MFA_REQUIRED` → the in-place code step | sign in as `owner` |
 * | `AUTH_MFA_INVALID` | any code other than `000000` |
 * | forced password change | sign in as `newbie` |
 * | forced MFA enrollment | sign in as `owner` after its password change |
 * | `AUTH_DEVICE_LIMIT_REACHED` | sign in as `crowded` |
 * | `AUTH_PASSWORD_WEAK` + `details.new_password` | change to a password under 12 characters |
 * | the three revoke modes | `/security` |
 *
 * **No artificial latency**, anywhere. A fake delay makes a pending state look
 * better than it will behave.
 *
 * ## State lives in this module, in memory
 *
 * A fixture server needs to remember that a password was changed, or the forced
 * gate never clears and the app is unusable. It resets on reload, which is
 * correct: so does the session.
 */

/** The demo credential, posted on the sign-in screen. Both go on go-live. */
export const DEMO_USERNAME = "admin";
export const DEMO_PASSWORD = "microworld";

/** The code this fixture accepts. Any other six digits is `AUTH_MFA_INVALID`. */
export const DEMO_OTP = "000000";

const BASE_USER: User = {
  id: "11111111-1111-4111-8111-111111111111",
  username: DEMO_USERNAME,
  authority_type: "admin",
  display_name: "Ramesh Shrestha",
  full_name: "Ramesh Shrestha",
  email: "ramesh@microworld.com.np",
  phone: "9801234567",
  is_active: true,
  must_change_password: false,
  mfa_enabled: false,
  mfa_enrollment_required: false,
  last_login: "2026-09-14T09:20:00Z",
  created_at: "2026-08-19T04:15:00Z",
};

/**
 * The four accounts, each one a state the screens must handle.
 *
 * `owner` is a superadmin so that `useCanUse` lets the eight superadmin-only
 * catalogue deletes through in later phases — and `admin` is the default so the
 * common case under test is the one most staff actually have.
 */
const ACCOUNTS: Record<string, { password: string; user: User }> = {
  [DEMO_USERNAME]: { password: DEMO_PASSWORD, user: BASE_USER },
  owner: {
    password: DEMO_PASSWORD,
    user: {
      ...BASE_USER,
      id: "22222222-2222-4222-8222-222222222222",
      username: "owner",
      authority_type: "superadmin",
      display_name: "Sita Sharma",
      full_name: "Sita Sharma",
      email: "sita@microworld.com.np",
      mfa_enabled: true,
    },
  },
  newbie: {
    password: DEMO_PASSWORD,
    user: {
      ...BASE_USER,
      id: "33333333-3333-4333-8333-333333333333",
      username: "newbie",
      display_name: "Bimal Thapa",
      full_name: "Bimal Thapa",
      email: "bimal@microworld.com.np",
      must_change_password: true,
      last_login: null,
    },
  },
  crowded: {
    password: DEMO_PASSWORD,
    user: {
      ...BASE_USER,
      id: "44444444-4444-4444-8444-444444444444",
      username: "crowded",
      display_name: "Anita Gurung",
      full_name: "Anita Gurung",
    },
  },
};

/** Mutable fixture state. Resets on reload — so does the real session. */
const state = {
  signedIn: undefined as string | undefined,
  /** Set by `enrollMfa`, consumed by `verifyMfa`. Mirrors the real two-step. */
  pendingEnrollment: false,
  deviceId: undefined as string | undefined,
};

function accountFor(username: string) {
  return ACCOUNTS[username.trim().toLowerCase()];
}

function currentUser(): User {
  const account = state.signedIn ? accountFor(state.signedIn) : undefined;
  if (!account) throw AUTH_ERROR("AUTHENTICATION_REQUIRED");
  return account.user;
}

export function signInFixture(
  values: SignInValues,
  device: DeviceIdentity,
): SignInResult {
  const account = accountFor(values.username);

  // Uniform, exactly as the real endpoint is. An unknown username and a wrong
  // password are indistinguishable here because they are indistinguishable
  // there — and because distinguishing them is a free enumeration oracle.
  if (!account || values.password !== account.password) {
    throw AUTH_ERROR("AUTH_CREDENTIALS_INVALID");
  }

  // The device ceiling. `crowded` stands in for "three devices already active",
  // so the 409 and its two-way-out message are reachable. Re-using a device id
  // this browser already registered is always allowed — that is the real rule,
  // and it is the escape the screen has to explain.
  if (account.user.username === "crowded" && state.deviceId !== device.id) {
    throw AUTH_ERROR("AUTH_DEVICE_LIMIT_REACHED");
  }

  if (account.user.mfa_enabled) {
    if (!values.otpCode) throw AUTH_ERROR("AUTH_MFA_REQUIRED");
    if (values.otpCode !== DEMO_OTP) throw AUTH_ERROR("AUTH_MFA_INVALID");
  }

  state.signedIn = account.user.username;
  state.deviceId = device.id;

  return {
    accessToken: `fixture-access-${account.user.username}`,
    // Present here because development is the transport that returns it in the
    // body. In production this key is absent and an HttpOnly cookie carries it.
    refreshToken: `fixture-refresh-${account.user.username}`,
    user: account.user,
  };
}

/**
 * Boot restore. Always `null` under fixtures, and that is not a gap.
 *
 * The restore depends on a `Secure; HttpOnly` cookie the browser holds and
 * JavaScript cannot read. There is no browser-side stand-in for that — a fixture
 * that "restored" would be pretending to a mechanism it does not have, and would
 * hide the one thing worth seeing: that development behaves like a lost session
 * on every reload, which is exactly what the contract says it does.
 */
export function refreshFixture(): SignInResult | null {
  return null;
}

export function meFixture(): User {
  return currentUser();
}

export function changePasswordFixture(values: PasswordChangeValues): void {
  const user = currentUser();
  const account = accountFor(user.username);
  if (!account) throw AUTH_ERROR("AUTHENTICATION_REQUIRED");

  if (values.current_password !== account.password) {
    throw AUTH_ERROR("AUTH_PASSWORD_INCORRECT");
  }

  // Django's `MinimumLengthValidator` at the project's configured 12, with the
  // message shaped the way the real one is — a list under the field name, which
  // is the whole reason `ApiErrorDetails` is an open map.
  if (values.new_password.length < 12) {
    throw AUTH_ERROR("AUTH_PASSWORD_WEAK", {
      new_password: [
        "This password is too short. It must contain at least 12 characters.",
      ],
    });
  }

  account.password = values.new_password;
  account.user = { ...account.user, must_change_password: false };

  // The real endpoint revokes every session, including this one. The caller
  // redirects to the door; clearing here is what makes that honest.
  state.signedIn = undefined;
}

export function enrollMfaFixture(): MfaEnrollment {
  const user = currentUser();
  if (user.mfa_enabled) throw AUTH_ERROR("AUTH_MFA_ALREADY_ENROLLED");

  state.pendingEnrollment = true;

  // A real base32 TOTP secret, and an `otpauth://` URI with the standard
  // parameters — so the QR this renders actually works in an authenticator app
  // against `DEMO_OTP`'s stand-in. Fabricated data that cannot be exercised is
  // how a QR ships upside down.
  const secret = "JBSWY3DPEHPK3PXPJBSWY3DPEHPK3PXP";
  const issuer = "Microworld";
  const label = encodeURIComponent(`${issuer}:${user.username}`);

  return {
    secret,
    otpauth_url: `otpauth://totp/${label}?secret=${secret}&issuer=${issuer}&algorithm=SHA1&digits=6&period=30`,
  };
}

export function verifyMfaFixture(code: string): void {
  const user = currentUser();
  const account = accountFor(user.username);
  if (!account) throw AUTH_ERROR("AUTHENTICATION_REQUIRED");

  if (!state.pendingEnrollment) throw AUTH_ERROR("AUTH_MFA_NOT_ENROLLED");
  if (code !== DEMO_OTP) throw AUTH_ERROR("AUTH_MFA_INVALID");

  state.pendingEnrollment = false;
  account.user = {
    ...account.user,
    mfa_enabled: true,
    mfa_enrollment_required: false,
  };
  // Deliberately does NOT clear `state.signedIn`: the real `verify` leaves the
  // current session alive, which is what lets the forced gate land in the app.
}

export function disableMfaFixture(values: MfaDisableValues): void {
  const user = currentUser();
  const account = accountFor(user.username);
  if (!account) throw AUTH_ERROR("AUTHENTICATION_REQUIRED");

  // A superadmin cannot disable — mandatory for that tier. The control is not
  // rendered for them, so this is the belt to that braces.
  if (user.authority_type === "superadmin") {
    throw AUTH_ERROR("AUTH_MFA_MANDATORY");
  }
  if (!user.mfa_enabled) throw AUTH_ERROR("AUTH_MFA_NOT_ENROLLED");
  if (values.current_password !== account.password) {
    throw AUTH_ERROR("AUTH_PASSWORD_INCORRECT");
  }
  if (values.code !== DEMO_OTP) throw AUTH_ERROR("AUTH_MFA_INVALID");

  account.user = { ...account.user, mfa_enabled: false };
  // Revokes every session, as the real one does.
  state.signedIn = undefined;
}

/**
 * Three devices, because three is the ceiling and a screen that explains the
 * ceiling should be testable at it.
 *
 * Every row is **active** — `is_active: true`, `revoked_reason: ""`,
 * `revoked_at: null` — because that is all either session endpoint ever returns.
 * A fixture that invented a revoked row would make a dead column look alive and
 * get it built.
 */
export function sessionsFixture(): Session[] {
  const active: Session[] = [
    {
      id: "aaaaaaa1-0000-4000-8000-000000000001",
      device_id: state.deviceId ?? "unknown-device",
      device_name: "Mac · Chrome",
      ip_address: "202.79.32.14",
      user_agent: "Mozilla/5.0",
      is_active: true,
      revoked_reason: "",
      revoked_at: null,
      last_used_at: "2026-09-15T04:10:00Z",
      idle_expires_at: "2026-09-15T16:10:00Z",
      expires_at: "2026-09-22T04:10:00Z",
      created_at: "2026-09-15T04:02:00Z",
    },
    {
      id: "aaaaaaa1-0000-4000-8000-000000000002",
      device_id: "counter-terminal",
      device_name: "Windows · Edge",
      ip_address: "202.79.32.14",
      user_agent: "Mozilla/5.0",
      is_active: true,
      revoked_reason: "",
      revoked_at: null,
      last_used_at: "2026-09-14T11:45:00Z",
      idle_expires_at: "2026-09-14T23:45:00Z",
      expires_at: "2026-09-21T11:45:00Z",
      created_at: "2026-09-12T03:30:00Z",
    },
    {
      id: "aaaaaaa1-0000-4000-8000-000000000003",
      device_id: "shop-phone",
      device_name: "Android · Chrome",
      ip_address: "27.34.18.201",
      user_agent: "Mozilla/5.0",
      is_active: true,
      revoked_reason: "",
      revoked_at: null,
      last_used_at: "2026-09-13T07:12:00Z",
      idle_expires_at: "2026-09-13T19:12:00Z",
      expires_at: "2026-09-20T07:12:00Z",
      created_at: "2026-09-09T06:00:00Z",
    },
  ];

  return active.filter((session) => !revoked.has(session.id));
}

/** Which fixture sessions have been revoked this page-load. */
const revoked = new Set<string>();

export function revokeSessionsFixture(body: RevokeRequest): RevokeResult {
  currentUser();
  const all = sessionsFixture();
  const current = all[0]?.id;

  const targets = body.session_id
    ? all.filter((s) => s.id === body.session_id)
    : body.others_only
      ? all.filter((s) => s.id !== current)
      : all;

  if (body.session_id && targets.length === 0) {
    throw AUTH_ERROR("AUTH_SESSION_NOT_FOUND");
  }

  for (const session of targets) revoked.add(session.id);

  // A revoke that took the current session ends it, exactly as the real one
  // does — the caller is what notices and redirects.
  if (targets.some((session) => session.id === current)) {
    state.signedIn = undefined;
  }

  return { revoked: targets.length };
}
