/**
 * Duplicates module group.
 *
 * Only the group's own page lives here. A complaint's *membership* of a group is
 * a workspace tab, because grouping never moves a complaint out of its own
 * record — it records that two complaints describe one incident, and each is
 * still worked on its own.
 */
export * from "./group-detail";
