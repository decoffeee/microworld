import type {
  Completion,
  EmployeeProfileSelf,
  SectionSegment,
  SubjectCompletion,
} from "@/lib/profiles";
import type { SectionDefinition } from "./profile.sections";
import type { SectionRecord } from "./profileView";

export interface ProfileState {
  profile: EmployeeProfileSelf | null;
  completion: Completion | null;
  subjectCompletion: SubjectCompletion | null;
  organizationId: string | null;
  isLoading: boolean;
  isError: boolean;
  /** No profile in this context — HR has to create one. */
  hasNoProfile: boolean;
  /** More than one membership and none chosen. */
  needsOrganization: boolean;
  /** Archived profiles reject every write; the page goes read-only. */
  isWritable: boolean;
  refetch: () => void;
}

/** A section's rows plus everything the list needs to render honestly. */
export interface SectionData {
  definition: SectionDefinition;
  rows: SectionRecord[];
  isLoading: boolean;
  /** The actor holds no role binding carrying this section's read key. */
  isDenied: boolean;
  isError: boolean;
  /**
   * An audited section that hasn't been asked for yet. Reading it writes an
   * access event naming the viewer, so it loads on request rather than on mount.
   */
  isUndisclosed: boolean;
  disclose: () => void;
  refetch: () => void;
}

export interface SectionFormModalProps {
  definition: SectionDefinition;
  profileId: string;
  organizationId: string | null;
  opened: boolean;
  onClose: () => void;
  /** Present when editing; absent when adding. */
  record?: SectionRecord | null;
}

export interface SectionListProps {
  data: SectionData;
  profileId: string;
  organizationId: string | null;
  /** Archived profile — show records, offer no controls. */
  readOnly: boolean;
}

export interface ProfileHeaderProps {
  profile: EmployeeProfileSelf;
  organizationId: string | null;
  readOnly: boolean;
}

export interface CompletionCardProps {
  completion: SubjectCompletion;
  /** Groups the subject genuinely cannot satisfy themselves. */
  awaitingReview: boolean;
}

export interface BiographyPanelProps {
  profile: EmployeeProfileSelf;
  organizationId: string | null;
  readOnly: boolean;
}

export interface PhotoManagerProps {
  profile: EmployeeProfileSelf;
  organizationId: string | null;
  readOnly: boolean;
}

export interface HistoryTabProps {
  organizationId: string | null;
}

export interface VerificationBadgeProps {
  status: string;
  /** Renders the smaller inline form used inside list rows. */
  compact?: boolean;
}

export type { SectionSegment };
