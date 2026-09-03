export { ModuleWatches } from "./watches";
export { ModuleWatchNew } from "./pages/new";
export { ModuleWatchEdit } from "./pages/edit";
export { ModuleWatchView } from "./pages/view";

/**
 * The watch vocabulary is exported because Watches is where it is written down,
 * and Stories describes the same objects. Re-declaring `WatchStatus` beside each
 * consumer is how a fourth status ends up recognised in three places.
 */
export type {
  EntityRef,
  QueryPreview,
  Watch,
  WatchDetail,
  WatchFormValues,
  WatchHealth,
  WatchKind,
  WatchListParams,
  WatchListResult,
  WatchStatus,
  WatchUsage,
} from "./watches.types";

export { WATCH_TONES } from "./watches.constants";

/** Stories reads this to label the watch behind a story and its deep link. */
export { useWatchOptions } from "./watches.hooks";
