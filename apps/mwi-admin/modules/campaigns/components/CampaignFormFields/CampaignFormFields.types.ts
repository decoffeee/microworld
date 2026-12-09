import type { ReactNode } from "react";

import type { CampaignServerErrors } from "../../campaigns.types";

export interface CampaignFormFieldsProps {
  /** Published once — the code is shown, not editable. */
  codeLocked?: boolean;
  /** Ended — the window is shown, not editable. */
  datesLocked?: boolean;
  /** Messages from a refused write, shown inline on the field they belong to. */
  serverErrors?: CampaignServerErrors;
  /** One line under the date pair — the BS twins, or why the dates are fixed. */
  windowNote?: ReactNode;
}
