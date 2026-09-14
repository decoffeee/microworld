# API Contract — Company

> Synced from: `docs/backend/company/` · backend version **1.0.0** (2026-08-18) ·
> synced 2026-09-14
> Global conventions: [`_conventions.md`](./_conventions.md) — read that first.
> Re-sync with `/sync-api mwi-admin company` when the Change History moves past
> 1.0.0.

**Base path:** `/api/v1/company/` · **5 endpoints, of which 3 are this app's**
(`store_profile`: profile read, profile update, hours set) plus **1 of the 3
shared media routes**. The two public endpoints belong to `apps/mwi-web`.
Phase 7.

**The profile is an enforced singleton.** There is no create, no list, and there
can never be a second row — it is created server-side on first touch.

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
  /** NEVER public. Absent from CompanyPublic entirely. */
  pan_number: string;
  contact_email: string;
  support_email: string;
  phone_primary: string;
  phone_secondary: string;
  address: string;
  /** Decimal strings with 6 places ("27.704300"), or null. */
  latitude: string | null;
  longitude: string | null;
  facebook_url: string;
  instagram_url: string;
  tiktok_url: string;
  traffic_note: string;
  /** READ-ONLY here. The three image fields are write-only. */
  media: MediaMap;
  updated_at: string;
}

/**
 * Each value is a relative streaming path (`/company/media/<field>/`) or null
 * when unset. `logo_light` is FOR dark backgrounds; `logo_dark` FOR light ones.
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
  /** Wall-clock Nepal time, "HH:MM:SS". */
  opens_at: string | null;
  closes_at: string | null;
  is_closed: boolean;
}
```

> ### ⚠ `weekday` is 0-indexed from **Monday**
>
> `0` = Monday … `6` = Sunday. §5 says it explicitly: _"Python convention, not
> ISO's 1–7."_ JavaScript's `Date.getDay()` is 0 = **Sunday**, so a naive
> mapping shifts the entire week by one day and the store appears to open on the
> wrong days. Convert at the API layer, once.

## Endpoints — all three, plus the media route

| Endpoint                  | Method | Permission key              | Risk   | Returns                           |
| ------------------------- | ------ | --------------------------- | ------ | --------------------------------- |
| `/company/admin/profile/` | GET    | `company.profile.read`      | low    | `CompanyAdmin` (incl. PAN)        |
| `/company/admin/profile/` | PATCH  | `company.profile.update`    | medium | `CompanyAdmin`                    |
| `/company/admin/hours/`   | PUT    | `company.business_hour.set` | medium | `BusinessHour[]`, weekday-ordered |
| `/company/media/<field>/` | GET    | `company.profile.media`     | low    | **raw bytes**                     |

### The profile form — `PATCH /company/admin/profile/`

**Send:** any subset of `name`, `tagline`, `description`, `pan_number`,
`contact_email`, `support_email`, `phone_primary`, `phone_secondary`, `address`,
`latitude`, `longitude`, `facebook_url`, `instagram_url`, `tiktok_url`,
`traffic_note` (as JSON) **and/or** `logo_light`, `logo_dark`, `hero_image` as
`multipart/form-data` file parts — JPEG/PNG/WEBP, content-validated by decoding,
**logos ≤ 2 MB, hero ≤ 5 MB**.

> ### The three image fields are write-only
>
> **Uploads never echo back.** Read them from the **`media` map** instead. The
> PATCH response does carry the refreshed `media` paths for anything uploaded —
> but **the path does not change when the bytes do**, so a browser that already
> cached `/company/media/logo_light/` will keep showing the old image.
>
> **Bust the cache key yourself** after a successful upload — append the
> response's `updated_at` as a query string, or a client-side nonce. Nothing
> about the URL tells you it changed.

> **Images can be replaced, never cleared.** `null` is rejected, and there is no
> delete endpoint. **Do not render a "remove image" control** — and note the
> replaced bytes are never cleaned up from storage (open question 13).

Changes are **live on the public profile immediately**.

Errors: `VALIDATION_ERROR` (400) — image oversize, undecodable, or outside
JPEG/PNG/WEBP; malformed email, URL or decimal. Per-field messages in
`error.details`.

### Business hours — `PUT /company/admin/hours/`

> **Send a bare JSON array of exactly 7 rows, not an object.**

- **One row per `weekday` 0–6, each exactly once.**
- A closed row may send its times as `null` (or anything — they are nulled
  server-side).
- **An open row needs both times, and `closes_at` must be after `opens_at`.**
- **There is no per-day update.** Always send the full week; it replaces
  wholesale and re-submitting is fully supported.

`COMPANY_HOURS_INVALID` (400) — weekdays are not exactly 0–6 once each, an open
row is missing a time, or close is not after open. **The message names the
weekday**, which is the only thing that makes it actionable in a 7-row grid.

The public profile's `hours` and `is_open_now` reflect the new week immediately.

### `is_open_now` — read it, never compute it

It is server-derived against **Nepal time (UTC+5:45)** at the moment of the
request. `null` means **"hours not set"**, not "closed". It appears only on the
_public_ profile shape, which this app does not call — but the admin screen
should say what it will mean once hours are saved.

> **There is no holiday or exception calendar** (§9), so `is_open_now` is
> weekly-schedule-versus-clock only: **a festival closure reads "open"**. Note it
> on the hours screen. In Nepal that is not an edge case.

## Error codes

| Code                    | HTTP | Where                                                           |
| ----------------------- | ---: | --------------------------------------------------------------- |
| `COMPANY_HOURS_INVALID` |  400 | hours PUT — the message names the weekday                       |
| `VALIDATION_ERROR`      |  400 | profile PATCH — bad image, email, URL or decimal                |
| `PERMISSION_DENIED`     |  403 | authenticated but not an administrator                          |
| `NOT_FOUND`             |  404 | media: unknown field name, or a whitelisted field with no image |

The media 404 is **the generic `NOT_FOUND`** — this app declares no
per-resource not-found code.

## Gaps & assumptions

Echoed into `docs/backend/_project/OPEN-QUESTIONS.md`.

1. **Images cannot be cleared, only replaced**, and a replaced image's old bytes
   remain in storage. No cleanup, no delete endpoint.
2. **No holiday or exception calendar** — a festival closure reads "open".
3. **No multi-branch.** Exactly one store profile; a second would be a schema
   change.
4. **No contact-form inbox.** The public contact page is display-only.
5. **No key-value settings table.** Deliberately not built — the one candidate
   knob, the delivery fee, stayed a per-order staff-entered amount.
6. **Staff versus Admin is not distinguishable.** The concept intends Staff
   read-only / Admin write, but the `is_staff` gate cannot separate them — **any
   staff account can write the profile and read the PAN.**
7. `pan_number` has **no documented format validation**. It is a free string as
   far as the contract says, and it is the one field on this form that is
   genuinely sensitive.

## The typed layer

Generated in **Phase 7** (`modules/company`). Fixtures-first; Phase 10 is the
cutover.

Three things the API layer absorbs so no component sees them:

- **The weekday mapping.** Convert 0 = Monday once, at the boundary.
- **The bare-array body** on the hours `PUT` — a `Record<weekday, row>` is the
  natural form state and the wrong wire shape.
- **The media cache key.** One helper that takes a `MediaMap` path plus the
  profile's `updated_at` and returns the URL to render, so no `<Image>` call site
  has to remember that a replaced image keeps its path.
