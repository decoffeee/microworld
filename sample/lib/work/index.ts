/**
 * Frozen shared contract for the backend `work` domain (60 endpoints, backend
 * v1.5.0). Imported by every work surface — cases, tasks, calendar, dashboard —
 * so DTOs / enums / query keys / error handling / reads / commands / mutations
 * / view-model helpers are defined once. See `apps/mintflow/docs/api-contracts/
 * work.md` for the digest this traces to. Module-specific `*.api.ts` files
 * (e.g. `dashboard/dashboard.api.ts`) hold only that module's own reads;
 * anything shared across modules lives here instead.
 */

export * from "./enums";
export * from "./types";
export * from "./queryKeys";
export * from "./errors";
export * from "./mappers";
export * from "./directory";
export * from "./api";
export * from "./commands";
export * from "./mutations";
export * from "./myTasks";
export * from "./taskBoard";
export * from "./boardCommands";
