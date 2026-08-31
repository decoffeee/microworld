import type { QueryClientConfig } from "@tanstack/react-query";
import type { ReactNode } from "react";

export interface QueryClientWrapperProps {
  children: ReactNode;
  /**
   * Overrides merged over the framework defaults. `defaultOptions.queries` is
   * merged key-by-key, so passing one option keeps the rest of the defaults
   * rather than replacing the whole object.
   */
  config?: QueryClientConfig;
}
