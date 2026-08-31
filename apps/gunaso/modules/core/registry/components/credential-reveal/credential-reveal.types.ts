import type { RegisterResult } from "../../registry.types";

export interface CredentialRevealProps {
  /**
   * The register response, or `null` when nothing has been registered.
   *
   * Held in component state by the caller and never persisted, logged, or put
   * in a URL — this object is the only copy that will ever exist.
   */
  result: RegisterResult | null;
  /** Runs once the operator confirms they have recorded and handed over the credential. */
  onAcknowledge: () => void;
}

export interface CopyRowProps {
  label: string;
  value: string;
  /** Sits under the value — what the operator needs to know to read it aloud. */
  hint: string;
}
