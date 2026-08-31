/**
 * Forwarding module group — the handoff a complaint makes to an external body.
 *
 * Only the preview and delivery pages live here. Steps 1 and 2 (drafting and
 * marking ready) are a workspace tab, because until a handoff is confirmed it is
 * still a property of the complaint rather than a record of its own.
 */
export * from "./handoff";
