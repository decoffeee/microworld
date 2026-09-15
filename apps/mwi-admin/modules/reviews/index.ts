export { ModuleReviews } from "./reviews";

export type {
  ModerateReviewInput,
  ReviewModeration,
  ReviewStatus,
} from "./reviews.types";

/** Exposed for `modules/overview`, which counts pending reviews via `meta.count`. */
export { listReviews } from "./reviews.api";
