export interface PollingNoticeProps {
  /** True while the record is still moving. False stops the notice entirely. */
  isPolling: boolean;
  /** True while a poll is in flight — drives the subdued activity dot only. */
  isFetching?: boolean;
}

export interface UsePollingIntervalOptions {
  /** Stop polling once the record reaches a state nothing will move it out of. */
  isTerminal: boolean;
  /** First interval, in ms. Defaults to 5s. */
  initialMs?: number;
  /** Ceiling, in ms. Defaults to 60s. */
  maxMs?: number;
}
