# Stories — API contract (frontend proposal)

> **Status: proposal.** No backend docs exist for this domain (`docs/backend/`
> has no `stories/`). This file records the shape the frontend was built against
> so the backend can meet it or the frontend can be reconciled to what arrives.
> When backend docs land, run `/sync-api mojito-app stories`; the digest it
> produces replaces this file.

A **story** is one real-world event, not one URL. The documents underneath it are
**items**. Everything on these endpoints follows from that: the incumbent reports
in mentions, so a wire story carried by fourteen syndicators reads as fourteen
things happening, and grouping the documents under the event they are about is
what makes every figure mean something.

## Endpoints

Inside the platform's `{ success, data, meta }` envelope, which `lib/api.ts`
unwraps. Authentication is the app's bearer token.

| Method  | Path                   | Body           | Returns                |
| ------- | ---------------------- | -------------- | ---------------------- |
| `GET`   | `/stories/`            | —              | `Story[]` + `meta`     |
| `GET`   | `/stories/{id}/`       | —              | `StoryDetail`          |
| `PATCH` | `/stories/{id}/`       | `{ name }`     | `StoryDetail`          |
| `GET`   | `/stories/{id}/items/` | —              | `StoryItem[]` + `meta` |
| `PATCH` | `/items/{id}/`         | `{ override }` | `StoryItem`            |
| `POST`  | `/items/{id}/hide/`    | —              | `StoryItem`            |
| `POST`  | `/items/{id}/unhide/`  | —              | `StoryItem`            |

**There is no create and no delete.** A story is made by the machine from the
items a watch collects, and closed by the machine when it stops moving. The one
field a person may set is the name.

### List parameters

| Param       | Values                                                                          | Notes                      |
| ----------- | ------------------------------------------------------------------------------- | -------------------------- |
| `page`      | integer, 1-based                                                                |                            |
| `page_size` | integer                                                                         | the UI defaults to 20      |
| `search`    | string                                                                          | **story names only**       |
| `ordering`  | `mentions_24h` · `velocity` · `independent_items` · `last_seen`, `-` to descend | default `-mentions_24h`    |
| `status`    | `live` · `fading` · `closed`                                                    | one value                  |
| `tone`      | `negative` · `mixed` · `neutral` · `positive`                                   | one value                  |
| `watch`     | a watch id                                                                      | the deep link from a watch |

### Item parameters

| Param            | Values                              | Notes                                        |
| ---------------- | ----------------------------------- | -------------------------------------------- |
| `page`           | integer                             | the UI pages at 25                           |
| `page_size`      | integer                             |                                              |
| `channel`        | one `Channel`                       | absent means every channel                   |
| `polarity`       | `negative` · `neutral` · `positive` | filters on the **override where one exists** |
| `include_hidden` | boolean                             | default false                                |

Items come back **newest first**. `hiddenTotal` is returned whether or not the
page includes the hidden ones — the heading has to be able to say how many are
out of sight.

## Shape

The TypeScript owner is `modules/core/stories/stories.types.ts`. Summary:

| Field                         | Type             | Notes                                                   |
| ----------------------------- | ---------------- | ------------------------------------------------------- |
| `id` · `name`                 | `string`         | the name is the only writable field                     |
| `watchId` · `watchName`       | `string`         | the watch is denormalised so the list needs one request |
| `status`                      | `StoryStatus`    | machine-derived from velocity and last-seen             |
| `tone` · `split`              |                  | the split is percent and sums to 100                    |
| `mentions24h` · `velocityPct` | `number`         | velocity is percent against the previous 24h            |
| `spark`                       | `number[]`       | twelve two-hourly points, oldest first                  |
| `items` · `independentItems`  | `number`         | **always reported together**                            |
| `sources`                     | `number`         |                                                         |
| `reach`                       | `number \| null` | `null` when no source in the story reports one          |
| `firstSeenAt` · `lastSeenAt`  | ISO timestamps   |                                                         |

`StoryDetail` adds `net`, `daily` (`DayVolume[]`, ≤30 days, oldest first),
`divergence` (press and social on one clock plus a `reading` sentence),
`topSources` (top eight), `originals`, `signals`, and the audit counts
`overrides` and `hidden`.

`StoryItem` carries the machine's `polarity` and `score` **and**, separately, a
human `override` with who set it and when.

## Rules the frontend relies on

- **`polarity` is never overwritten by an override.** The override sits beside
  it. The row says a person disagreed rather than quietly reading as agreement,
  and `override: null` restores the machine's score rather than deleting a fact.
- **`items` and `independentItems` are always both present.** One without the
  other is the incumbent's mistake, and every surface here shows the pair.
- **`null` reach means "no source reports one".** It renders as an em dash,
  never as zero.
- **Hiding is reversible and visible.** A hidden item stays fetchable with
  `include_hidden`, and `hiddenTotal` is always returned. An item that vanished
  with no way to find it would make the counts unauditable.
- **`reading` fields are sentences** — the machine's own interpretation,
  rendered verbatim.
- **Numbers are numbers.** Formatting is the frontend's.
- **404 on `/stories/{id}/` is a real answer** and renders as the not-found
  state, not as an error.
- **Status is not settable.** It is derived; a `PATCH` carrying one should be
  refused rather than silently ignored.

## Mock data

`modules/core/stories/stories.fixtures.ts` — twelve stories whose per-watch
counts match `watches.fixtures.ts` exactly, over ids from
`modules/core/_shared/fixture-world.ts`. Items are generated from a seeded
generator, with one Reuters wire copied fourteen times, a mirror reporting no
reach, a Devanagari title, one pre-overridden item and two hidden ones. Delete
it when the endpoints exist.
