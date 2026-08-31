"use client";

import { useParams } from "next/navigation";

import { DirectoryDetail } from "./components";

/**
 * Route wrapper for `/directory/[profileId]`. Reads the param here so the card
 * itself stays a plain component that can be rendered anywhere.
 */
export function ModuleDirectoryDetail() {
  const params = useParams<{ profileId: string }>();
  const profileId = params?.profileId ?? "";
  return <DirectoryDetail profileId={profileId} />;
}
