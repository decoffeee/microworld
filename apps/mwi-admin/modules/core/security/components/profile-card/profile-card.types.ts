import type { ReactNode } from "react";

import type { User } from "@/modules/core/auth";

export interface ProfileCardProps {
  user: User;
}

export interface ReadOnlyFieldProps {
  icon: ReactNode;
  label: string;
  value: string;
  variant?: "mono";
  /** Under the value — the email's verified/pending line. */
  hint?: ReactNode;
}

export interface EmailHintProps {
  user: User;
}
