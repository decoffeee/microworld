import type { DirectoryParams } from "@/lib/profiles";

/**
 * Which directory filters this app offers, and why the rest are left out.
 *
 * The backend accepts thirteen. Four are surfaced because a person looking for
 * a colleague actually reaches for them; the rest are either administrative
 * (`profile_status`, `verification_status`, `membership_status`,
 * `profile_completion_min`/`_max`) or need infrastructure mintflow does not
 * have — `organization_unit_id` and `position_id` would want a unit and
 * position picker, which is the same gap that still defers case assignment
 * (`docs/GAPS.md` Gap 4).
 */
export interface DirectoryFilters {
  q: string;
  skill: string;
  language: string;
  hasPhoto: boolean;
}

export const EMPTY_FILTERS: DirectoryFilters = {
  q: "",
  skill: "",
  language: "",
  hasPhoto: false,
};

export const PAGE_SIZE = 24;

/** Filters that are not at their default — drives the "clear" affordance. */
export function activeFilterCount(filters: DirectoryFilters): number {
  let count = 0;
  if (filters.skill.trim()) count += 1;
  if (filters.language.trim()) count += 1;
  if (filters.hasPhoto) count += 1;
  return count;
}

/**
 * Build the request. Blank values are omitted rather than sent empty — the
 * backend treats a present-but-blank `q` differently from an absent one, and a
 * non-blank `q` takes over from the other filters entirely.
 */
export function toDirectoryParams(
  organization: string,
  filters: DirectoryFilters,
  page: number,
): DirectoryParams {
  const params: DirectoryParams = {
    organization,
    page,
    page_size: PAGE_SIZE,
  };
  if (filters.q.trim()) params.q = filters.q.trim();
  if (filters.skill.trim()) params.skill = filters.skill.trim();
  if (filters.language.trim()) params.language = filters.language.trim();
  if (filters.hasPhoto) params.has_photo = true;
  return params;
}

/** Read filters out of the URL, so a search can be shared or reloaded. */
export function fromSearchParams(
  params: URLSearchParams,
): DirectoryFilters & { page: number } {
  const page = Number(params.get("page") ?? "1");
  return {
    q: params.get("q") ?? "",
    skill: params.get("skill") ?? "",
    language: params.get("language") ?? "",
    hasPhoto: params.get("has_photo") === "true",
    page: Number.isFinite(page) && page > 0 ? page : 1,
  };
}

/** Write filters back to the URL, omitting defaults to keep it readable. */
export function toSearchParams(
  filters: DirectoryFilters,
  page: number,
): URLSearchParams {
  const params = new URLSearchParams();
  if (filters.q.trim()) params.set("q", filters.q.trim());
  if (filters.skill.trim()) params.set("skill", filters.skill.trim());
  if (filters.language.trim()) params.set("language", filters.language.trim());
  if (filters.hasPhoto) params.set("has_photo", "true");
  if (page > 1) params.set("page", String(page));
  return params;
}
