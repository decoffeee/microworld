export { ModuleRegistry } from "./registry";
export { ModuleRegistryNew } from "./pages/new";
export { ModuleRegistryEdit } from "./pages/edit";

/**
 * The complaint vocabulary is exported because the registry is where it was
 * first written down, and every later module — the workspace, the queues, the
 * duplicate group — describes the same records. Re-declaring `ComplaintStatus`
 * next to each of them is how a tenth status ends up recognised in nine places.
 */
export type {
  Complaint,
  ComplaintContent,
  ComplaintDetail,
  ComplaintFormValues,
  ComplaintListParams,
  ComplaintListResult,
  ComplaintStatus,
  IdentityMode,
  RegisterFailure,
  RegisterResult,
  SourceChannel,
} from "./registry.types";

export {
  CHANNEL_GLYPHS,
  CHANNEL_LABELS,
  CHANNEL_OPTIONS,
  IDENTITY_LABELS,
  IDENTITY_OPTIONS,
  SEARCH_PLACEHOLDER,
  SEARCH_SCOPE_LABEL,
  STATUS_LABELS,
} from "./registry.constants";
