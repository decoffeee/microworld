import type { PolicyApplication } from "../../policy.types";

export interface AppRailProps {
  apps: PolicyApplication[];
  total: number;
  page: number;
  pageSize: number;
  onPageChange: (page: number) => void;
  /** `null` means "All applications" — no `?app=` filter on the tree. */
  selectedAppKey: string | null;
  onSelect: (appKey: string | null) => void;
  onOpenDetail: (appKey: string) => void;
}
