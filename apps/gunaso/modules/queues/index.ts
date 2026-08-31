/**
 * Queue module group — the six cross-complaint work lists.
 *
 * Four of them appear in the nav rail. Supplements and scanning deliberately do
 * not: neither is work this operator can clear — they are things staff read
 * while an administrator decides — so they are reached from the dashboard,
 * where they read as status rather than as a promise of work.
 *
 * **Only the module entry points are re-exported here**, not each module's
 * internals. Two of the six independently named their status vocabulary
 * `STATE_TONES`, which is correct inside each — a forwarding state and a
 * notification state are different vocabularies that happen to share a role —
 * and a star re-export of both would collide. A consumer that genuinely needs a
 * queue's internals imports from that queue's own barrel.
 */
export { ModuleQueueCandidates } from "./candidates";
export { ModuleQueueForwarding } from "./forwarding";
export { ModuleQueueNotifications } from "./notifications";
export { ModuleQueueScanning } from "./scanning";
export { ModuleQueueSupplements } from "./supplements";
export { ModuleQueueUnclassified } from "./unclassified";
