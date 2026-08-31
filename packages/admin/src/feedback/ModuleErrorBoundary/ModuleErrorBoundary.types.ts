import type { ReactNode } from "react";

export interface ModuleErrorBoundaryProps {
  /** The module content being guarded. */
  children: ReactNode;
  /**
   * Rendered instead of the default fallback. Receives the caught error and a
   * reset callback that re-mounts `children`.
   */
  fallback?: (error: Error, reset: () => void) => ReactNode;
  /**
   * When any value in this array changes, the boundary clears its error and
   * re-renders — typically the module's route params or active record id.
   */
  resetKeys?: readonly unknown[];
  /** Reported alongside the error, so logs identify the module. */
  moduleName?: string;
  /** Side-channel for logging. Never swallow the error here. */
  onError?: (error: Error, info: { componentStack?: string | null }) => void;
}

export interface ModuleErrorBoundaryState {
  error: Error | null;
}
