# Brief — API contract (frontend proposal)

> **Status: proposal.** No backend docs exist for this domain (`docs/backend/`
> has no `brief/`). This file records the shape the frontend was built against so
> the backend can meet it or the frontend can be reconciled to what arrives. When
> backend docs land, run `/sync-api mojito-app brief`; the digest it produces
> replaces this file.

## Endpoint

`GET /brief/?range=30d`

One computed read; not a REST collection. Returns one `BriefSnapshot` inside the
platform's `{ success, data, meta }` envelope, which `lib/api.ts` already unwraps.

| Param   | Values               | Today                                          |
| ------- | -------------------- | ---------------------------------------------- |
| `range` | `30d` · `7d` · `24h` | only `30d` is served; the UI disables the rest |

Authentication: the app's bearer token. `401` is handled by `lib/api.ts`.
`404` for a subject with no data yet should return an empty snapshot
(`stories: []`) rather than an error — the UI renders it as the empty state.

## Shape

The TypeScript owner is `modules/core/brief/brief.types.ts`. Summary:

| Field          | Type                    | Notes                                                                                               |
| -------------- | ----------------------- | --------------------------------------------------------------------------------------------------- |
| `range`        | `BriefRange`            | echoed back                                                                                         |
| `meta`         | `BriefMeta`             | subject **and `watchId`**, edition/collected/compiled ISO timestamps, item counts, `sourcesMissing` |
| `net`          | `NetSentiment`          | `value` (points), `deltaPoints`, `deltaDays`, `reason`, daily `series`, `ticks`, `annotation`       |
| `signal`       | `SignalSummary \| null` | kind, headline, reading, `storyId`, press/social series, from/to labels                             |
| `stories`      | `StorySummary[]`        | split (percent, sums to 100), tone, `mentions24h`, `velocityPct`, 12-point `spark`                  |
| `stats`        | `StatSummary[]`         | `value: number` + `format` — never pre-formatted text                                               |
| `dailyVolume`  | `DayVolume[]`           | counts per polarity per ISO date, oldest first                                                      |
| `distribution` | `ScoreDistribution`     | 20 bins over −1…+1, mean, median, stdDev, count, `reading`                                          |
| `channels`     | `ChannelMatrix`         | `counts[channel][day]`, short day labels, `reading`                                                 |
| `shareOfVoice` | `ShareOfVoice`          | rows with `sharePct`, `deltaPoints`, `isSubject`; `reading`                                         |
| `hourly`       | `HourlyProfile`         | 24 `mean` + 24 `today`, `flaggedFrom` index or `null`, `reading`                                    |
| `sources`      | `SourceRow[]`           | kind, items, `reach` or `null`, split, `quietHours` or `null`                                       |
| `calibration`  | `Calibration \| null`   | buckets (forecast %, observed %, count), `brier`, `resolved`, `right`, `reading`                    |

## Rules the frontend relies on

- **Numbers are numbers.** Formatting (`14.2M`, `−0.14`, `+41`) is the frontend's.
- **Labels the API buckets are strings.** Axis ticks (`"4 Aug"`), day labels
  (`"Wed"`), and the signal's `from`/`to` are already formatted — the API owns the
  bucketing.
- **Readings are sentences.** `reading` fields are the machine's one-sentence
  interpretation and are rendered verbatim under the chart.
- **Nullable means "not yet".** `signal: null` hides the signal region;
  `calibration: null` renders "no forecasts resolved yet"; `reach: null` renders
  an em dash, never zero.
- **Sums.** A `SentimentSplit` sums to 100; `dailyVolume` totals are the sum of
  its three counts.
- **`meta.watchId` and every `stories[].id` are real ids**, resolvable at
  `/watches/{id}` and `/stories/{id}`. The board links to both. An id the other
  endpoints do not know is worse than no id — the link would 404 rather than
  render as text.

## Mock data

`modules/core/brief/brief.fixtures.ts` — deterministic, one scenario (a fictional
grocer on the third day of a recall). Delete it when the endpoint exists.
