export interface AppDetailDrawerProps {
  /** `null` renders the drawer closed; the query only fires once a key is set. */
  appKey: string | null;
  onClose: () => void;
  onOpenEndpoint: (permissionKey: string) => void;
}
