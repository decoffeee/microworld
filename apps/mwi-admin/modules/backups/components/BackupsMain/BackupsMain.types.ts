import type { ReactNode } from "react";

import type { BackupsActivity } from "../../backups.types";

export interface BackupsMainProps {
  /** The shell's table and pagination, rendered beneath the notice. */
  children?: ReactNode;
  /** Passed through `DataTableShell`'s `mainComponentProps`. */
  activity: BackupsActivity;
}
