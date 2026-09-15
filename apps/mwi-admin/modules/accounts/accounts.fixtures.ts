import type { ListParams } from "@peppermint/admin";

import { ACCOUNTS_ERROR } from "./accounts.constants";
import type {
  AccountCreateResult,
  AdminRevokeSessionsInput,
  AuthEvent,
  BlockAccountInput,
  CreateAccountValues,
  PasswordResetResult,
  RevokeResult,
  Session,
  UpdateAccountValues,
  User,
} from "./accounts.types";

/**
 * The stand-in for the `accounts` superadmin surface.
 *
 * **Delete in the same commit that swaps `accounts.api.ts`'s bodies**
 * (Phase 10).
 *
 * ## A superadmin row exists on purpose
 *
 * `owner` below is a **superadmin**, seeded specifically so "nobody manages a
 * superadmin" is something this build can actually show, not just assert:
 * it appears in `listAccounts` like any other row, and every mutating
 * function `require()`s it and then 404s exactly as `authenticate` §9
 * describes an out-of-tier target — the same code as "does not exist" and
 * "is yourself", indistinguishably.
 *
 * `me` (id `a0000000-…-0000000000aa`) stands in for the signed-in caller, so
 * `getAccount`/`blockAccount`/etc. against that id also 404 — the third of
 * the three causes behind one code.
 *
 * ## What each mutation returns, deliberately mismatched with `customers`
 *
 * `block`/`restore`/`reset-mfa` return **empty** here (§4's endpoint table),
 * unlike `customers`' block/restore which return the refreshed record. This
 * file honours that: `blockAccount`/`restoreAccount`/`resetAccountMfa`
 * mutate `state` and return `undefined`, and the caller (`accounts.hooks.ts`)
 * invalidates rather than writing a response into the cache.
 *
 * State is module-scoped and in memory: it resets on reload.
 */

const uuid = () =>
  typeof crypto !== "undefined" && crypto.randomUUID
    ? crypto.randomUUID()
    : `fixture-${Math.random().toString(36).slice(2, 10)}`;

const CALLER_ID = "a0000000-0000-4000-8000-0000000000aa";
const SUPERADMIN_ID = "a0000000-0000-4000-8000-0000000000bb";

const state = {
  users: [
    {
      id: CALLER_ID,
      username: "owner",
      authority_type: "superadmin",
      display_name: "The store owner",
      full_name: "Store Owner",
      email: "owner@microworld.example",
      phone: "9800000000",
      is_active: true,
      must_change_password: false,
      mfa_enabled: true,
      mfa_enrollment_required: false,
      last_login: "2026-09-15T04:00:00Z",
      created_at: "2026-01-01T00:00:00Z",
    },
    {
      // A second superadmin id, distinct from the caller, so "outside the
      // caller's managed tier" and "is yourself" are two different rows an
      // operator can actually click and see behave the same way.
      id: SUPERADMIN_ID,
      username: "founder",
      authority_type: "superadmin",
      display_name: "Founding partner",
      full_name: "Founding Partner",
      email: "founder@microworld.example",
      phone: "9800000001",
      is_active: true,
      must_change_password: false,
      mfa_enabled: true,
      mfa_enrollment_required: false,
      last_login: "2026-08-02T09:30:00Z",
      created_at: "2026-01-01T00:00:00Z",
    },
    {
      id: "b0000000-0000-4000-8000-000000000001",
      username: "priya.admin",
      authority_type: "admin",
      display_name: "Priya Shrestha",
      full_name: "Priya Shrestha",
      email: "priya@microworld.example",
      phone: "9811122233",
      is_active: true,
      must_change_password: false,
      mfa_enabled: true,
      mfa_enrollment_required: false,
      last_login: "2026-09-14T10:05:00Z",
      created_at: "2026-02-01T08:00:00Z",
    },
    {
      // Freshly provisioned — never signed in, still on its issued password,
      // no MFA yet. Exercises `emptyLabel` on `last_login` and every "bad
      // state" boolean at once.
      id: "b0000000-0000-4000-8000-000000000002",
      username: "newbie.admin",
      authority_type: "admin",
      display_name: "Rabin Karki",
      full_name: "Rabin Karki",
      email: "rabin@microworld.example",
      phone: "9822233344",
      is_active: true,
      must_change_password: true,
      mfa_enabled: false,
      mfa_enrollment_required: false,
      last_login: null,
      created_at: "2026-09-13T06:00:00Z",
    },
    {
      // Blocked — exercises the header's Restore control and
      // `ACCOUNT_ACCESS_TONES.blocked`.
      id: "b0000000-0000-4000-8000-000000000003",
      username: "old.admin",
      authority_type: "admin",
      display_name: "Suman Rai",
      full_name: "Suman Rai",
      email: "suman@microworld.example",
      phone: "9833344455",
      is_active: false,
      must_change_password: false,
      mfa_enabled: false,
      mfa_enrollment_required: false,
      last_login: "2026-07-20T11:00:00Z",
      created_at: "2026-03-05T07:00:00Z",
    },
  ] as User[],

  sessions: [
    {
      id: uuid(),
      userId: "b0000000-0000-4000-8000-000000000001",
      device_id: "device-priya-laptop",
      device_name: "Priya's laptop",
      ip_address: "202.51.3.12",
      user_agent: "Mozilla/5.0",
      is_active: true,
      revoked_reason: "",
      revoked_at: null,
      last_used_at: "2026-09-14T10:05:00Z",
      idle_expires_at: "2026-09-14T22:05:00Z",
      expires_at: "2026-09-21T10:05:00Z",
      created_at: "2026-09-14T10:05:00Z",
    },
    {
      id: uuid(),
      userId: "b0000000-0000-4000-8000-000000000001",
      device_id: "device-priya-phone",
      device_name: "Priya's phone",
      ip_address: "202.51.3.40",
      user_agent: "Mozilla/5.0 (Mobile)",
      is_active: true,
      revoked_reason: "",
      revoked_at: null,
      last_used_at: "2026-09-13T18:30:00Z",
      idle_expires_at: "2026-09-14T06:30:00Z",
      expires_at: "2026-09-20T18:30:00Z",
      created_at: "2026-09-13T18:30:00Z",
    },
  ] as (Session & { userId: string })[],

  events: [
    {
      id: uuid(),
      userId: "b0000000-0000-4000-8000-000000000001",
      event_type: "account_created",
      actor_username: "owner",
      subject_username: "priya.admin",
      success: true,
      reason: "",
      ip_address: null,
      device_id: "",
      created_at: "2026-02-01T08:00:00Z",
    },
    {
      id: uuid(),
      userId: "b0000000-0000-4000-8000-000000000001",
      event_type: "forced_password_change",
      actor_username: "priya.admin",
      subject_username: "priya.admin",
      success: true,
      reason: "",
      ip_address: "202.51.3.12",
      device_id: "device-priya-laptop",
      created_at: "2026-02-01T08:10:00Z",
    },
    {
      id: uuid(),
      userId: "b0000000-0000-4000-8000-000000000001",
      event_type: "mfa_enabled",
      actor_username: "priya.admin",
      subject_username: "priya.admin",
      success: true,
      reason: "",
      ip_address: "202.51.3.12",
      device_id: "device-priya-laptop",
      created_at: "2026-02-01T08:15:00Z",
    },
    {
      id: uuid(),
      userId: "b0000000-0000-4000-8000-000000000001",
      event_type: "login_failure",
      actor_username: null,
      subject_username: "priya.admin",
      success: false,
      reason: "Wrong password.",
      ip_address: "202.51.3.99",
      device_id: "device-unknown",
      created_at: "2026-09-10T21:14:00Z",
    },
    {
      id: uuid(),
      userId: "b0000000-0000-4000-8000-000000000001",
      event_type: "login_success",
      actor_username: "priya.admin",
      subject_username: "priya.admin",
      success: true,
      reason: "",
      ip_address: "202.51.3.12",
      device_id: "device-priya-laptop",
      created_at: "2026-09-14T10:05:00Z",
    },
    {
      id: uuid(),
      userId: "b0000000-0000-4000-8000-000000000003",
      event_type: "account_blocked",
      actor_username: "owner",
      subject_username: "old.admin",
      success: true,
      reason: "Left the company — access revoked on the last day.",
      ip_address: null,
      device_id: "",
      created_at: "2026-07-21T09:00:00Z",
    },
  ] as (AuthEvent & { userId: string })[],
};

function require(id: string): User {
  const user = state.users.find((row) => row.id === id);
  // The three causes behind one code, collapsed on purpose: superadmin
  // targets (`SUPERADMIN_ID`, and `owner` itself), the caller's own id
  // (`CALLER_ID`), and a genuinely missing id all take this branch.
  if (!user || user.id === CALLER_ID || user.authority_type === "superadmin") {
    throw ACCOUNTS_ERROR("AUTH_USER_NOT_FOUND");
  }
  return user;
}

function paginate<T>(
  rows: T[],
  page: number,
  pageSize: number,
): { rows: T[]; total: number } {
  const start = (page - 1) * pageSize;
  // An out-of-range page is the generic `NOT_FOUND` (`inventory` §9's DRF
  // paginator behaviour), not `AUTH_USER_NOT_FOUND` — the id itself is fine,
  // only the page is out of range. `accounts.api.ts` is what tells the two
  // apart and folds this one into an empty page.
  if (page > 1 && start >= rows.length) throw ACCOUNTS_ERROR("NOT_FOUND");
  return { rows: rows.slice(start, start + pageSize), total: rows.length };
}

function pageSizeOf(params: ListParams): number {
  const filters = (params.filters ?? {}) as Record<string, unknown>;
  return Number(filters.page_size ?? 20);
}

// ─── The queue ───────────────────────────────────────────────────────────────

export function listAccounts(params: ListParams): {
  rows: User[];
  total: number;
} {
  // The superadmin rows are visible in the queue — §7 restricts *management*
  // by tier, not the list itself, and this module deliberately seeds one so
  // the hierarchy rule is something an operator can see enforced when they
  // click through to it, not merely something this file asserts.
  return paginate(state.users, params.page ?? 1, pageSizeOf(params));
}

export function getAccount(id: string): User {
  return structuredClone(require(id));
}

// ─── Create ──────────────────────────────────────────────────────────────────

export function createAccount(
  values: CreateAccountValues,
): AccountCreateResult {
  if (state.users.some((row) => row.username === values.username)) {
    throw ACCOUNTS_ERROR("AUTH_USERNAME_TAKEN");
  }

  // The one client-unreachable refusal the digest names: `authority_type:
  // "staff"` is a 400 on the field. The create modal never offers it, so this
  // branch exists only to keep the fixture honest with the contract.
  if ((values.authority_type as string) === "staff") {
    throw ACCOUNTS_ERROR("VALIDATION_ERROR", {
      authority_type: ["That tier no longer exists."],
    });
  }

  const trimmedPassword = values.password.trim();
  if (trimmedPassword && trimmedPassword.length < 12) {
    throw ACCOUNTS_ERROR("AUTH_PASSWORD_WEAK", {
      password: ["This password must be at least 12 characters long."],
    });
  }

  const user: User = {
    id: uuid(),
    username: values.username,
    authority_type: "admin",
    display_name: values.display_name,
    full_name: values.full_name,
    email: values.email,
    phone: values.phone,
    is_active: true,
    must_change_password: true,
    mfa_enabled: false,
    mfa_enrollment_required: false,
    last_login: null,
    created_at: new Date().toISOString(),
  };
  state.users.push(user);

  // Absent, not present-and-empty, when the operator supplied their own —
  // exactly the contract's rule for this key.
  return trimmedPassword
    ? { user: structuredClone(user) }
    : {
        user: structuredClone(user),
        temporary_password: generateTemporaryPassword(),
      };
}

// ─── Update ──────────────────────────────────────────────────────────────────

export function updateAccount(id: string, values: UpdateAccountValues): User {
  const user = require(id);
  user.display_name = values.display_name;
  user.full_name = values.full_name;
  user.email = values.email;
  user.phone = values.phone;
  return structuredClone(user);
}

// ─── Block / restore ─────────────────────────────────────────────────────────

export function blockAccount(id: string, _input: BlockAccountInput): void {
  const user = require(id);
  user.is_active = false;
  revokeAllFor(id);
}

export function restoreAccount(id: string): void {
  const user = require(id);
  user.is_active = true;
}

// ─── Secure this account ─────────────────────────────────────────────────────

export function resetAccountPassword(id: string): PasswordResetResult {
  require(id);
  revokeAllFor(id);
  return { temporary_password: generateTemporaryPassword() };
}

export function resetAccountMfa(id: string): void {
  const user = require(id);
  user.mfa_enabled = false;
  revokeAllFor(id);
}

// ─── Sessions ────────────────────────────────────────────────────────────────

export function listAccountSessions(id: string): Session[] {
  require(id);
  return state.sessions
    .filter((row) => row.userId === id)
    .map(({ userId: _userId, ...session }) => session);
}

export function revokeAccountSessions(
  id: string,
  input: AdminRevokeSessionsInput,
): RevokeResult {
  require(id);

  if (input.session_id) {
    const before = state.sessions.length;
    const target = state.sessions.find(
      (row) => row.userId === id && row.id === input.session_id,
    );
    if (!target) throw ACCOUNTS_ERROR("AUTH_SESSION_NOT_FOUND");
    state.sessions = state.sessions.filter(
      (row) => row.id !== input.session_id,
    );
    return { revoked: before - state.sessions.length };
  }

  return { revoked: revokeAllFor(id) };
}

function revokeAllFor(id: string): number {
  const before = state.sessions.length;
  state.sessions = state.sessions.filter((row) => row.userId !== id);
  return before - state.sessions.length;
}

// ─── Activity ────────────────────────────────────────────────────────────────

export function listAccountEvents(
  id: string,
  params: ListParams,
): { rows: AuthEvent[]; total: number } {
  require(id);

  const rows = state.events
    .filter((event) => event.userId === id)
    // Newest first (§4) — computed here rather than stored pre-sorted, so a
    // fixture edit that appends a row out of order still renders correctly.
    .sort((a, b) => b.created_at.localeCompare(a.created_at))
    .map(({ userId: _userId, ...event }) => event);

  return paginate(rows, params.page ?? 1, pageSizeOf(params));
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

/** A plausible-looking generated password — never actually validated anywhere. */
function generateTemporaryPassword(): string {
  const alphabet = "ABCDEFGHJKMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789";
  let out = "";
  for (let i = 0; i < 14; i += 1) {
    out += alphabet[Math.floor(Math.random() * alphabet.length)];
  }
  return out;
}
