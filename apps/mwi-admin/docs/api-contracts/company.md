# API Contract — Company

> Synced from: `docs/backend/company/` · backend version **1.4.1** (2026-12-08) ·
> synced 2026-12-09
> Global conventions: [`_conventions.md`](./_conventions.md) — read that first
> (media URLs, the one-file upload rule and the credential gates live there;
> they are repeated below only where company's own text is misleading).
> Re-sync with `/sync-api mwi-admin company` when the Change History moves past
> 1.4.1.

**Base path:** `/api/v1/company/` · **5 endpoints, of which 3 are this app's**
(profile read, profile update, hours set) plus **1 of the 3 shared media
routes**. The public profile endpoint belongs to `apps/mwi-web`.

**The profile is an enforced singleton.** There is no create, no list, and there
can never be a second row — the database enforces it as well as the service.

## Changes since 1.0.0 (the last sync)

| Ver.  | Change                                                                                                              | Kind                |
| ----- | ------------------------------------------------------------------------------------------------------------------- | ------------------- |
| 1.1.0 | `CompanyAdmin` gains **`hours`** (the week, or `[]` until first set)                                                | added               |
| 1.1.0 | `media` paths are **versioned**: `…/media/logo_light/?v=<µs>`. The URL changes whenever the bytes do                | changed             |
| 1.2.0 | An image field sent as JSON **`null` clears it** (was "rejected"); a cleared or replaced file is deleted            | changed (behaviour) |
| 1.2.0 | Public profile carries `Cache-Control: public, max-age=60`                                                          | added (web only)    |
| 1.3.0 | Public endpoints ignore a sent token; the public profile returns the full shape with defaults before the first save | changed (web only)  |
| 1.4.0 | Both shapes gain **`whatsapp_number`**, **`map_url`**, **`vat_registered`**; **`pan_number` is public**             | added + changed     |
| 1.4.1 | Image validation moved from `inventory` to `core.media`. No contract change                                         | none                |

## Deviations from the global conventions

- **Every write returns 200.** The module has no create.
- **Not paginated anywhere** — single objects and a fixed 7-row array.
- **No enums at all.** The module has no choice fields.
- `message` is an **empty string throughout this module**.
- The media endpoint returns **raw bytes**, not the envelope.
- **No list, search, filter or ordering params anywhere.**
- Text fields are **Unicode-normalized server-side** — do not rely on
  byte-identical round-trips of accented or Devanagari input. A form that
  compares its initial value against the response to decide "dirty" can see a
  false change; compare against what came back, not against what was typed.

## Models

```ts
/** The staff view. */
export interface CompanyAdmin {
  id: string;
  name: string;
  tagline: string;
  description: string;
  /** PUBLIC since 1.4.0 — shown in the storefront footer. */
  pan_number: string;
  /** Since 1.4.0. Public; shown beside the PAN ("VAT registered"). */
  vat_registered: boolean;
  contact_email: string;
  support_email: string;
  phone_primary: string;
  phone_secondary: string;
  /** Since 1.4.0. E.164 ("+9779801234567") or "" (storefront hides the button). */
  whatsapp_number: string;
  address: string;
  /** Decimal strings with 6 places ("27.704300"), or null. */
  latitude: string | null;
  longitude: string | null;
  /** Since 1.4.0. https map place page for "Visit store", or "". */
  map_url: string;
  facebook_url: string;
  instagram_url: string;
  tiktok_url: string;
  traffic_note: string;
  /** READ-ONLY here. The three image fields are write-only. */
  media: MediaMap;
  updated_at: string;
  /** Since 1.1.0. The 7 rows weekday-ordered, or [] until first set. Written via PUT /admin/hours/. */
  hours: BusinessHour[];
}

/**
 * Each value is a ROOT-RELATIVE, VERSIONED path, e.g.
 * `/api/v1/company/media/logo_light/?v=1787045400000000`, or null when unset.
 * `v` is the row's `updated_at` in microseconds, so a replaced image always
 * arrives under a new URL. Use it exactly as given — keep `?v=`.
 * `logo_light` is FOR dark backgrounds; `logo_dark` FOR light ones.
 */
export interface MediaMap {
  logo_light: string | null;
  logo_dark: string | null;
  hero_image: string | null;
}

/** One row per weekday. Times are null exactly when `is_closed` is true. */
export interface BusinessHour {
  /** 0 = Monday … 6 = Sunday. Python convention, NOT ISO's 1–7. */
  weekday: number;
  /** Wall-clock Nepal time, "HH:MM:SS" (send "HH:MM" or "HH:MM:SS"). */
  opens_at: string | null;
  closes_at: string | null;
  is_closed: boolean;
}
```

`CompanyPublic` (web only) is `CompanyAdmin` minus `id` and `updated_at`, plus
`is_open_now: boolean | null`. Since 1.4.0 it **includes** `pan_number`,
`vat_registered`, `whatsapp_number` and `map_url`.

> ### ⚠ `weekday` is 0-indexed from **Monday**
>
> `0` = Monday … `6` = Sunday. §5 says it explicitly: _"Python convention, not
> ISO's 1–7."_ JavaScript's `Date.getDay()` is 0 = **Sunday**, so a naive
> mapping shifts the entire week by one day and the store appears to open on the
> wrong days. Convert at the API layer, once.

## Endpoints — all three, plus the media route

| Endpoint                  | Method | Permission key              | Risk   | Returns                                |
| ------------------------- | ------ | --------------------------- | ------ | -------------------------------------- |
| `/company/admin/profile/` | GET    | `company.profile.read`      | low    | `CompanyAdmin` (incl. PAN and `hours`) |
| `/company/admin/profile/` | PATCH  | `company.profile.update`    | medium | `CompanyAdmin`                         |
| `/company/admin/hours/`   | PUT    | `company.business_hour.set` | medium | `BusinessHour[]`, weekday-ordered      |
| `/company/media/<field>/` | GET    | `company.profile.media`     | low    | **raw bytes** (public, no auth)        |

> **There is no `GET /company/admin/hours/`.** The hours route is `PUT` only
> (openapi confirms). Read the week from the profile's `hours` (1.1.0) — one
> request feeds both the form and the grid.

### The profile form — `PATCH /company/admin/profile/`

**Send:** any subset of the fields below (JSON body), **and/or** one image as a
`multipart/form-data` file part. In a multipart request the text fields travel
beside the file as form values.

| Field                                           | Rule (server)                                                                                                                                                                                                 |
| ----------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `name`                                          | required (non-blank), ≤ 150                                                                                                                                                                                   |
| `tagline`                                       | ≤ 200, blank ok                                                                                                                                                                                               |
| `description`                                   | text, blank ok                                                                                                                                                                                                |
| `pan_number`                                    | ≤ 20, ASCII, blank ok. **No documented format.** Public                                                                                                                                                       |
| `vat_registered`                                | boolean (default `false`). Public                                                                                                                                                                             |
| `contact_email` / `support_email`               | email or blank                                                                                                                                                                                                |
| `phone_primary` / `phone_secondary`             | ≤ 20, blank ok, **no format rule**                                                                                                                                                                            |
| `whatsapp_number`                               | blank, or `+` then **8–15 digits, no leading zero** after `+`; spaces and dashes are dropped first (`+977 980-1234567` → `+9779801234567`). A local number (`98…`) is a `VALIDATION_ERROR`. Stored ≤ 16 chars |
| `address`                                       | ≤ 255, blank ok                                                                                                                                                                                               |
| `latitude` / `longitude`                        | decimal(9,6) string, or `null`                                                                                                                                                                                |
| `map_url`                                       | blank, or an **`https://`** URL (http is refused), ≤ 500                                                                                                                                                      |
| `facebook_url` / `instagram_url` / `tiktok_url` | URL or blank                                                                                                                                                                                                  |
| `traffic_note`                                  | ≤ 255, blank ok                                                                                                                                                                                               |
| `logo_light` / `logo_dark` / `hero_image`       | file part: JPEG/PNG/WEBP, decoded (not trusted by extension); **logos ≤ 2 MB, hero ≤ 5 MB**; metadata stripped (`core.media`). JSON `null` **clears**                                                         |

> ### ⚠ One file per request
>
> Core sets `DATA_UPLOAD_MAX_NUMBER_FILES = 1` project-wide (core §3, 1.28.0):
> **a request carrying two files is refused with `BAD_REQUEST` (400) before
> anything is saved.** Company §7's "and/or `logo_light`, `logo_dark`,
> `hero_image`" reads as if several may ride together — they may not. Content's
> contract says it outright ("send the second image in its own PATCH"). Send
> each changed image as its own PATCH (text fields can ride with the first).

> ### The three image fields are write-only
>
> **Uploads never echo back.** Read them from the **`media` map**. The PATCH
> response carries the refreshed, **re-versioned** `media` paths — the `?v=`
> moves on every save, so the browser cache can never serve a stale image. **No
> client-side cache-buster is needed**; appending one produces a second `?v=`.

> ### Images can now be removed (1.2.0)
>
> Send the field as JSON `null` — e.g. `{ "hero_image": null }` — and its
> `media` path becomes `null`; the file is deleted from storage after commit. A
> replaced file is deleted the same way. A "Remove" control is now legitimate.

> ### `media` paths are root-relative, not base-relative
>
> Core §3 (1.7.0): _"a **relative** path to a streaming endpoint … Prefix your
> API origin."_ The path already contains `/api/v1/`. This app's Axios
> `baseURL` is `…/api/v1`, so passing the path to `api.get()` as-is requests
> `…/api/v1/api/v1/company/media/…`. Resolve against the **origin** of
> `NEXT_PUBLIC_API_URL`. The company media route is public, so no bearer token
> is needed either.

Changes are **live on the public profile immediately**; a storefront reader may
see the previous profile for up to a minute (its 60-second cache). One audit
event per PATCH (`app_label: "company"`, `entity_type: "company"`).

Errors: `VALIDATION_ERROR` (400) — image oversize, undecodable, or outside
JPEG/PNG/WEBP; malformed email, URL or decimal; a local or malformed
`whatsapp_number`; a non-https `map_url`. Per-field messages in
`error.details`. `BAD_REQUEST` (400) — more than one file in the request.

### Business hours — `PUT /company/admin/hours/`

> **Send a bare JSON array of exactly 7 rows, not an object.**

- **One row per `weekday` 0–6, each exactly once.**
- A closed row may send its times as `null` (or anything — they are nulled
  server-side).
- **An open row needs both times, and `closes_at` must be after `opens_at`**
  (no overnight spans).
- **There is no per-day update.** Always send the full week; it replaces
  wholesale and re-submitting is fully supported.

`COMPANY_HOURS_INVALID` (400) — weekdays are not exactly 0–6 once each, an open
row is missing a time, or close is not after open. **The message names the
weekday**, which is the only thing that makes it actionable in a 7-row grid.

The response is the 7 stored rows. Because `CompanyAdmin.hours` now carries the
same week, **write the response into the profile cache's `hours`** (or
invalidate the profile) after a save. The public profile's `hours` and
`is_open_now` reflect the new week immediately.

### `is_open_now` — read it, never compute it

It is server-derived against **Nepal time (UTC+5:45)** at the moment of the
request. `null` means **"hours not set"**, not "closed". It appears only on the
_public_ profile shape, which this app does not call — but the admin screen
should say what it will mean once hours are saved.

> **There is no holiday or exception calendar** (§9, owner-declined
> 2026-09-26), so `is_open_now` is weekly-schedule-versus-clock only: **a
> festival closure reads "open"**. Note it on the hours screen. In Nepal that is
> not an edge case.

## Error codes

| Code                                                             | HTTP | Where                                                                                                           |
| ---------------------------------------------------------------- | ---: | --------------------------------------------------------------------------------------------------------------- |
| `COMPANY_HOURS_INVALID`                                          |  400 | hours PUT — the message names the weekday                                                                       |
| `VALIDATION_ERROR`                                               |  400 | profile PATCH — bad image, email, URL, decimal, WhatsApp number, `map_url`                                      |
| `BAD_REQUEST`                                                    |  400 | profile PATCH with more than one file part (core)                                                               |
| `PERMISSION_DENIED`                                              |  403 | authenticated but not an administrator                                                                          |
| `AUTH_PASSWORD_CHANGE_REQUIRED` / `AUTH_MFA_ENROLLMENT_REQUIRED` |  403 | any staff endpoint, while the session is held at a credential gate (core §3, 1.22.0) — not a permission problem |
| `NOT_FOUND`                                                      |  404 | media: unknown field name, or a whitelisted field with no image                                                 |
| `METHOD_NOT_ALLOWED`                                             |  405 | e.g. a `GET` on `/admin/hours/`                                                                                 |

The media 404 is **the generic `NOT_FOUND`** — this app declares no
per-resource not-found code.

## Gaps & assumptions

Echoed into `docs/backend/_project/OPEN-QUESTIONS.md`.

1. ~~Images cannot be cleared~~ — **resolved in 1.2.0**: JSON `null` clears, and
   cleared/replaced files are deleted.
2. **No holiday or exception calendar** — a festival closure reads "open".
   Owner-declined 2026-09-26 (ROADMAP §17.1).
3. **No multi-branch.** Exactly one store profile; a second would be a schema
   change.
4. **No contact-form inbox.** The public contact page is display-only.
   Owner-declined 2026-09-26.
5. **No key-value settings table.** Deliberately not built.
6. **Admin versus superadmin is not distinguished.** Both carry `is_staff`, so
   **either can write the profile**. (The old "Staff vs Admin" wording is gone:
   the staff tier was removed.) Per-key enforcement needs its own approved
   backend session.
7. `pan_number` has **no documented format validation** (≤ 20 ASCII only). It is
   **public since 1.4.0** — no longer the sensitive field on this form; the UI
   must say it appears on the storefront footer.
8. **One file per request is not stated in company §7** — it comes from core's
   global upload limit. Assumed to apply here (it is a project setting). Saving
   two new images is therefore two PATCHes, two audit events, and not atomic.
9. **Megapixel cap unstated for company.** Content documents "≤ 5 MB and 40
   megapixels" through the same `core.media` validator; company §7 states only
   the byte caps. Assume the 40 MP cap applies too.
10. **`company_flows.md`'s endpoint table is stale** — it says the admin read
    "adds `pan_number`", which has been public since 1.4.0. §4 wins.
11. **Audit `actor_type` is always `"admin"`** for company writes (the service
    hardcodes it), even when a superadmin saves.

## The typed layer

`modules/company`. Live API (Phase 10 cutover done).

What the API layer absorbs so no component sees it:

- **The weekday mapping.** Convert 0 = Monday once, at the boundary.
- **The bare-array body** on the hours `PUT` — a `Record<weekday, row>` is the
  natural form state and the wrong wire shape.
- **The hours read comes from the profile** — there is no hours `GET`.
- **One media URL helper**: takes a `MediaMap` path and returns
  `origin(NEXT_PUBLIC_API_URL) + path`, unchanged otherwise (keeps `?v=`, adds
  nothing). No `updated_at` cache key.
- **Multipart sequencing**: at most one file part per PATCH.
