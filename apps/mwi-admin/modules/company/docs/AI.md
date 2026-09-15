# Company Module AI Map

## Purpose

What the store looks like to the public — an enforced singleton.

One route, `/company`, and two tabs over two endpoints: the profile
(`PATCH`) and the week (`PUT`). `company` is the whole contract: three
endpoints plus a media route, no list, no create, no delete.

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

| File                         | Holds                                                                                                                                                    |
| ---------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `company.types.ts`           | `CompanyAdmin`, `MediaMap`, `BusinessHour`, the two form shapes, and `ProfilePatch`                                                                      |
| `company.constants.ts`       | **`WEEKDAYS`** — the one weekday conversion — the three media slots, the notes, error helpers                                                            |
| `company.schema.ts`          | `profileSchema`, `hoursSchema` — the per-row week validation that names the day                                                                          |
| `company.keys.ts`            | Two keys, neither parameterised: there is one profile and one week                                                                                       |
| `company.api.ts`             | The API seam. Real signatures, stubbed bodies; every function names its method, path and error codes, with a call snippet where the shape is not obvious |
| `company.fixtures.ts`        | The stand-in server. **Enforces the rules**, not just the shapes. Delete on go-live                                                                      |
| `company.hooks.ts`           | The two reads, the two writes, and the four wire⇄form converters                                                                                         |
| `company.tsx`                | `ModuleCompany` — the tab set and both panels                                                                                                            |
| `components/profile-fields/` | The profile's six sections, in risk order                                                                                                                |
| `components/media-slot/`     | One write-only image slot, previewed on the ground it is _for_                                                                                           |
| `components/hours-grid/`     | The seven-row week, and "Copy Monday"                                                                                                                    |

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
control is labelled by **use**, never by key — and each preview sits on the
ground the image is for, so a white-on-transparent logo uploaded into the wrong
slot is visible here instead of on the live storefront. `media-slot.module.css`
holds those two grounds, and **neither changes with the colour scheme**: the
dark-background logo must be checked against dark even while the operator works
in light mode.

**4. There is no remove control, on any slot.** `null` is rejected and no
delete endpoint exists. A remove button would be a control for an operation the
API does not have. The section says so in words rather than leaving the absence
to be noticed. Replaced bytes are never cleaned up from storage (open
question 13) — not a UI concern, but not a secret either.

**5. Previews are cache-busted with `updated_at`.** A replaced image **keeps its
path**, so nothing about the URL tells a browser the bytes changed — a cached
`/company/media/logo_light/` keeps showing the old image and the operator
concludes the upload failed. `mediaSrc` appends the profile's `updated_at`,
which is the one value that moves on every save. This is also why
`useSetHours` invalidates the profile: saving the week moves `updated_at`, and a
stale profile would leave the previews keyed to a stamp the server no longer
has.

**6. Image bytes are not form values.** `FormWrapper`'s values are the JSON
body; the files ride as multipart parts on the same request. So pending files
live in `useState` in the panel, and their `VALIDATION_ERROR` messages are read
out of `error.details` and passed to the slots by hand — there is no form field
to hang them on. They are cleared on success so a second save does not
re-upload bytes the server already has.

**7. `pan_number` has no client-side pattern, deliberately.** The contract
documents **no format validation** (open question 20). A guess — nine digits, a
prefix, a checksum — would reject a valid PAN on this screen with no way round
it. It is also last on the form and in its own section, because it is the one
genuinely sensitive value here and highest-risk-last is the rule.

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

**12. "Copy Monday" does not touch Saturday or Sunday.** The weekend is the part
that actually differs in a Nepali shop; overwriting it would cost more than the
four rows saved.

**13. `is_open_now` has no holiday calendar, and the screen says so.** It is
weekly-schedule-versus-Nepal-time only, so **a festival closure reads "open"**
(open question 19). In Nepal that is not an edge case, and an operator should
not learn it from a customer standing outside a closed shop on Dashain. This
app never calls the public endpoint that carries the field — the note is about
what the operator's schedule will _mean_ once saved.

**14. Any `is_staff` account can read _and_ write everything here, PAN
included.** The concept's staff-read-only / admin-write split **cannot be
expressed** against this contract (open question 3), so there is no
`useCanUse` in this module and no gated control. A 403 here means something
changed about the account, not about the screen.

## What not to touch

- `WEEKDAYS`, or its use as the source of the wire value — risks 1 and 2.
- The `label` on either logo slot, or the preview grounds — risk 3.
- The absence of a remove control — risk 4.
- `mediaSrc`, or the profile invalidation in `useSetHours` — risk 5.
- The `useState` holding pending files — risk 6.
- The absence of a `pan_number` pattern — risk 7.
- The string-typed coordinates — risk 8.
- The response-seeded forms — risk 9.
- The verbatim pass-through of `COMPANY_HOURS_INVALID` — risk 10.
- The seven-row normalisation in `hoursToForm` — risk 11.
- `COPY_MONDAY_TARGETS` — risk 12.
- `NO_HOLIDAY_CALENDAR_NOTE` — risk 13.
