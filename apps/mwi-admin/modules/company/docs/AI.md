# Company Module AI Map

## Purpose

What the store looks like to the public — an enforced singleton.

One route, `/company`, and two tabs over two endpoints: the profile
(`PATCH`, JSON for text and one multipart part per image) and the week (`PUT`).
Built against `company` 1.4: the hours come back **inside** the profile, and
WhatsApp, a map link and VAT registration are footer fields.

## Module type

`[CUSTOM]`. **Built inline by the orchestrator, not by a `module-builder`** —
`[CUSTOM]` and `[NOT_CONTAINED]` modules are, by the builder contract, and a
dispatched builder correctly refused this one.

No admin shell fits: every shell in the package is built around a collection,
and there can never be a second row here. The profile is created server-side
on first touch.

## Routes

| Route      | `app/` file                    | Renders         |
| ---------- | ------------------------------ | --------------- |
| `/company` | `app/(admin)/company/page.tsx` | `ModuleCompany` |

## Files

| File                         | Holds                                                                                                                                                                            |
| ---------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `company.types.ts`           | `CompanyAdmin` (incl. `hours`, `whatsapp_number`, `map_url`, `vat_registered`), `MediaMap`, `BusinessHour`, `MediaPatch`, the two form shapes, `ProfilePatch`, the panels' props |
| `company.constants.ts`       | **`WEEKDAYS`** — the one weekday conversion — `MEDIA_SLOTS`, the notes and hints, error helpers                                                                                  |
| `company.schema.ts`          | `profileSchema` (WhatsApp E.164, https-only map link, length limits, ASCII PAN), `hoursSchema` — the per-row week validation that names the day                                  |
| `company.keys.ts`            | `companyKeys`. One profile; the week lives in it                                                                                                                                 |
| `company.api.ts`             | `getProfile`, `updateProfile` (JSON), `patchMedia` (one file, or JSON `null` to remove), `setHours`                                                                              |
| `company.hooks.ts`           | `useProfile`, `useUpdateProfile`, `usePatchMedia` (merges only `media` + `updated_at`), `useSetHours` (writes `hours` into the profile), the wire⇄form converters                |
| `company.tsx`                | `ModuleCompany` — the tab set and both panels. The profile form is keyed by a counter bumped only on a **text** save                                                             |
| `components/profile-fields/` | The profile's sections, in risk order; each image slot is the shared `MediaSlot` from `@/components`                                                                             |
| `components/hours-grid/`     | The seven-row week, and "Copy Monday"                                                                                                                                            |

## Risks and the reasoning behind them

**1. `weekday` is `0` = Monday, and `WEEKDAYS` is the only place that knows it.**
Python's convention — **not** ISO's 1–7, and **not** `Date.getDay()`, where `0`
is Sunday. Anything that reaches for a `Date` to label a row shifts the whole
week by one day, and the store then appears to open on the wrong days. Nobody
notices until a customer arrives on a Sunday. The array index **is** the wire
value, and there is no `Date` anywhere in this module.

**2. The integer is never rendered.** A column of integers in a seven-row grid
is an invitation to get the week one day out. Rows are labelled by name.

**3. The two logo fields are named the opposite of how they read.**
`logo_light` is **for** dark backgrounds; `logo_dark` **for** light ones. Every
control is labelled by **use**, never by key — and each `MediaSlot` preview sits
on the ground the image is for (`MEDIA_SLOTS[].preview` → `ground`), so a
white-on-transparent logo uploaded into the wrong slot is visible here instead
of on the live storefront. The grounds **do not change with the colour scheme**.

**4. Each image saves on its own, and can be removed.** One file per request
(multipart), and remove sends JSON `null` for that field. Neither goes through
the form: `usePatchMedia` merges only `media` and `updated_at` into the cache
and the profile form is **not** remounted, so text typed but not yet saved
survives an image upload.

**5. Media URLs are root-relative and versioned by the server (`?v=`).** They go
through `toApiPath` and render with `AuthedImage` — no client cache-busting.

**6. The week lives in the profile.** `useSetHours` writes the response into the
profile's `hours`; `HoursForm` is keyed by those hours, so it reseeds after a
save.

**7. `pan_number` has no format pattern, deliberately.** The contract documents
**no format validation** (open question 20). The only client rules are the
server's: ≤ 20 ASCII characters. A guess at a format would reject a valid PAN
with no way round it. It sits last, under "Shown on the storefront footer", with
the VAT switch.

**8. Coordinates stay strings all the way through.** Six-decimal strings on the
wire; a `NumberInput` would round-trip them through a float and lose the last
place. The schema checks the shape of the string, not its value. `""` becomes
`null` at the boundary, because `""` is not a decimal.

**9. Dirty tracking compares against the response, never against what was
typed.** Text is Unicode-normalised server-side, so Devanagari or accented input
can come back byte-different. Both mutations write their response into the cache
and both forms re-seed from it — a form compared against the typed value would
show an unsaved change that **cannot be saved away**, and the operator would
press save forever.

**10. `COMPANY_HOURS_INVALID` is passed through verbatim.** The contract
guarantees its message **names the weekday**, _"the only thing that makes it
actionable in a 7-row grid"_. Any wording of our own would throw that away. The
client-side messages name the day too, so a server refusal and a client refusal
read the same and bind to the same row.

**11. The week always renders seven rows, whatever the server sent.** A missing
row would otherwise produce a six-row grid that can never be saved — the `PUT`
demands 0–6 once each — with no way for the operator to add the seventh. A gap
becomes a **closed** day, which is the safe reading: a day with no hours is not
open.

**12. "Copy Monday" fills the Nepali working week and leaves Saturday alone.**
The week works Sunday–Friday, so it copies to Sunday and Tuesday–Friday
(`COPY_MONDAY_TARGETS`). Saturday, the weekly holiday, is the row that actually
differs; overwriting it would cost more than the five rows saved.

**13. `is_open_now` has no holiday calendar, and the screen says so.** It is
weekly-schedule-versus-Nepal-time only, so **a festival closure reads "open"**
(open question 19). In Nepal that is not an edge case, and an operator should
not learn it from a customer standing outside a closed shop on Dashain. This
app never calls the public endpoint that carries the field — the note is about
what the operator's schedule will _mean_ once saved.

**14. Any staff account can read _and_ write everything here, PAN
included.** The contract has no read-only tier for the company profile, so
there is no `useCanUse` in this module and no gated control. A 403 here means something
changed about the account, not about the screen.

## What not to touch

- `WEEKDAYS`, or its use as the source of the wire value — risks 1 and 2.
- The `label` on either logo slot, or the preview grounds — risk 3.
- The per-image save and the text-save-only form key — risk 4.
- `toApiPath` + `AuthedImage` for previews — risk 5.
- The `hours` cache write in `useSetHours` — risk 6.
- The absence of a `pan_number` pattern — risk 7.
- The string-typed coordinates — risk 8.
- The response-seeded forms — risk 9.
- The verbatim pass-through of `COMPANY_HOURS_INVALID` — risk 10.
- The seven-row normalisation in `hoursToForm` — risk 11.
- `COPY_MONDAY_TARGETS` — risk 12.
- `NO_HOLIDAY_CALENDAR_NOTE` — risk 13.
