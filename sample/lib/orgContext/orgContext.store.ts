"use client";

/**
 * The actor's chosen organization, persisted across sessions.
 *
 * Only the *choice* lives here. The list of available organizations is server
 * state and belongs to React Query — this store holds one id and nothing else,
 * so it can never disagree with what the server says the actor may access.
 *
 * Persistence matters more than it looks: without it a multi-organization user
 * re-picks on every reload, and because the backend never defaults to "the
 * caller's organization", every documents and directory call would fail until
 * they did.
 */

import { create } from "zustand";
import { persist } from "zustand/middleware";

interface OrgContextStore {
  /** `null` until the actor picks, or when their previous pick is gone. */
  selectedOrganizationId: string | null;
  setSelectedOrganizationId: (organizationId: string | null) => void;
}

export const useOrgContextStore = create<OrgContextStore>()(
  persist(
    (set) => ({
      selectedOrganizationId: null,
      setSelectedOrganizationId: (organizationId) =>
        set({ selectedOrganizationId: organizationId }),
    }),
    { name: "mintflow-org-context" },
  ),
);
