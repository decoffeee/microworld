export { WorkspaceDuplicates } from "./duplicates";

export {
  duplicateKeys,
  useComplaintGroup,
  useGroupEvents,
  useGroupMembers,
  useGroupSearch,
  useQueueCandidate,
  useSuggestedMatches,
  useUnlinkMembership,
} from "./duplicates.hooks";

export {
  GROUPING_EXPLAINER,
  GROUP_SEARCH_CAPTION,
  GROUP_SEARCH_PLACEHOLDER,
  MATCH_FACTOR_LABELS,
  MINIMUM_UNLINK_REASON_LENGTH,
  NO_GROUP_COPY,
  SUGGESTIONS_CAPTION,
} from "./duplicates.constants";

export type {
  DuplicateGroupSummary,
  DuplicateMembership,
  GroupLifecycleStatus,
  GroupSearchResult,
  MatchFactor,
  MembershipEvent,
  MembershipEventKind,
  QueueCandidateVariables,
  SuggestedMatch,
  UnlinkMembershipVariables,
} from "./duplicates.types";
