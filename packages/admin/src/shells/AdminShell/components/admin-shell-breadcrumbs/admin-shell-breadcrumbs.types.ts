import type {
  AdminShellBreadcrumb,
  AdminShellLinkComponent,
} from "../../AdminShell.types.js";

export interface AdminShellBreadcrumbsProps {
  /** The trail, root first. The last item is the current page. */
  breadcrumbs: AdminShellBreadcrumb[];
  /** Element used for crumbs that carry an `href`. */
  linkComponent: AdminShellLinkComponent;
}
