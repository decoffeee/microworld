"use client";

import { useParams } from "next/navigation";
import type { ReactNode } from "react";

import { WorkspaceShell } from "./workspace";

/**
 * The segment layout for `/complaints/[id]`.
 *
 * Re-exported by `app/(staff)/complaints/[id]/layout.tsx`, which holds no logic
 * of its own. The id comes from `useParams` rather than from a server
 * component's `params`, matching how `ModuleRegistryEdit` already reads it —
 * one way to get a route param in this app, not two.
 *
 * Being a *layout* rather than something each tab renders is the point: the
 * header and tab bar mount once and stay mounted across every tab navigation,
 * so switching tabs neither refetches the complaint nor flashes the header.
 */
export function LayoutComplaintWorkspace({
  children,
}: {
  children: ReactNode;
}) {
  const params = useParams<{ id: string }>();

  return <WorkspaceShell complaintId={params.id}>{children}</WorkspaceShell>;
}

export default LayoutComplaintWorkspace;
