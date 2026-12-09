/**
 * The accounts module's public surface. Only what is here is importable from
 * `@/modules/accounts` — sibling modules and `app/` reach in through this
 * file and nothing deeper.
 */

export { ModuleAccounts } from "./accounts";
export { ModuleAccountView } from "./pages/view";

export type {
  AccountAdmin,
  AccountCreateResult,
  AdminRevokeSessionsInput,
  AuthErrorCode,
  AuthEvent,
  AuthEventType,
  AuthorityType,
  BlockAccountInput,
  CreateAccountValues,
  PasswordResetResult,
  RevokeResult,
  Session,
  UpdateAccountValues,
  User,
} from "./accounts.types";
