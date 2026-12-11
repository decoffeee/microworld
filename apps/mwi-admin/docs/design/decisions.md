# mwi-admin — design decisions

**Confirmed 2026-09-14** by `/design-decisions`, Phase 1.5 question gate.
Input to `/plan-module` → `docs/requirements/mwi-admin.md`.

Doctrine is `.claude/DESIGN.md`. Visual identity is
[`design-system.md`](./design-system.md). This file owns **what exists, in what
order, and why** — pages, field order, column order, icons. It restates neither.

> **No design phase.** Locked decision 1 of the build plan: the look is cloned
> from `mojito-app` whole. Nothing here proposes a new token, a new voice, or a
> new component in `@peppermint/ui` beyond six additive Phosphor re-exports.

---

## 0. The frame

**The app's one question:** _what needs my attention in the store right now, and
can I act on it?_

**Two audiences that pull opposite ways, and the split is deliberate:**

|           | `admin` — everyone who works here   | `superadmin` — the owner           |
| --------- | ----------------------------------- | ---------------------------------- |
| How often | **All day, every day**              | Rarely                             |
| Lives in  | Orders · Stock · Products · Reviews | Accounts · the eight deletes       |
| Wants     | **Density, keyboard, speed**        | **Clarity, one obvious next step** |

So the app has two fidelities. The **operational** surfaces (`orders`,
`catalogue/*`, `reviews`) are dense and quiet and optimise the hundredth
repetition. The **governance** surfaces (`accounts`, `company`, `audit`,
`policy`, `security`) are roomier and explain themselves, because nobody
builds muscle memory for something they do twice a year.

`DESIGN.md` Part 3's modifier is what licenses that: _for actions that are
frequent, safe and reversible, Speed jumps above Clarity._ Advancing an order is
frequent and reversible. Resetting someone's MFA is neither.

**Tone:** plain, quick, unflappable. Not "precise, analytical" — that was the
media product's tone and it is the wrong one for a shop counter.

**The context that shapes real content**, and is not decoration:

- **Devanagari** in product names, addresses and customer names, mixed with
  Latin model numbers. `--font-devanagari` already trails both stacks.
- **Bikram Sambat** on every user-facing `orders` date and every `audit` event.
  `dateColumn`'s `bsAccessor` renders BS on top — use it, never a second column.
- **NPR lakh grouping** (`2,15,000.00`, not `215,000.00`) with Western digits.
  `lib/money.ts` owns it.
- **Flaky connectivity is normal.** Every list needs a real request-failed state
  with a retry, not a toast that has already faded.

---

## 1. The palette has two jobs here, not three

`design-system.md` §1 names three colour jobs: **ink**, **red**, and the
**stance pair** (orange ↔ blue).

> **The stance pair has no job in this admin.** It encodes _against ↔ for_ — a
> media-analysis polarity. An ecommerce back office has no such axis. The tokens
> stay defined in `bit.css` and are referenced by nothing.

**Do not repurpose them as status colours.** §1 is explicit that _a colour never
does a second job_, and re-reading a validated **ordinal** scale as a
**categorical** one is the definition of a second job. Its contrast validation
was run for ordinal steps per arm; it says nothing about eight order statuses.

So every status set in this app is **word + icon + ink density, with red
reserved**, and the word is always the discriminator:

| Tone role                               | Means                                     | Used by                                                                                                                                                         |
| --------------------------------------- | ----------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **urgent-red** (`--bit-red`)            | bad news or money is wrong                | `cancelled` · `returned` · `return_requested` · `out_of_stock` · `rejected` · a blocked customer · `success: false` on an audit event · a negative payment fact |
| **live-ink** (the dark end of the ramp) | on the hook — a human owes this something | `pending` · `confirmed` · `processing` · `partial` · `low_stock` · `draft` · review `pending`                                                                   |
| **settled-grey** (`--bit-grey`)         | done, or waiting on somebody else         | `shipped` · `delivered` · `paid` · `published` · `in_stock` · `archived` · `unpaid` before confirmation                                                         |

Three tones for thirty-two states is not a shortfall — it is the doctrine
(`DESIGN.md` §1.9, Layer 4). Colour answers _does this need me?_; the word
answers _what is it?_ And the order queue is filtered by status tab most of the
time, so the reader is rarely comparing eight at once.

**No green, anywhere.** `design-system.md` §6 forbids it, and `delivered` reading
grey-and-quiet rather than green-and-triumphant is correct: a delivered order is
finished, not a celebration.

---

## 2. Module inventory — 13 modules, 21 routes

Each page names the question it answers. A page that cannot is not built.

| #   | Module               | Type          | Routes                                                | The admin question                                                     |
| --- | -------------------- | ------------- | ----------------------------------------------------- | ---------------------------------------------------------------------- |
| 1   | `core/auth`          | MultiPage     | `/sign-in` · `/force-password-change` · `/mfa-enroll` | Are you who you say you are?                                           |
| 2   | `core/security`      | Contained     | `/security`                                           | Is my own account safe, and where am I signed in?                      |
| 3   | `overview`           | Contained     | `/`                                                   | Is the store healthy right now, and what needs a human?                |
| 4   | `catalogue/taxonomy` | **Contained** | `/catalogue`                                          | How is the catalogue organised, and where can a product actually live? |
| 5   | `catalogue/products` | MultiPage     | `/catalogue/products` · `/new` · `/[id]`              | Which products are ready to sell, and which are stuck?                 |
| 6   | `catalogue/stock`    | MultiPage     | `/catalogue/stock` · `/[variantId]`                   | What are we about to run out of?                                       |
| 7   | `orders`             | MultiPage     | `/orders` · `/new` · `/[id]`                          | Which orders are stuck, unpaid, or urgent?                             |
| 8   | `customers`          | MultiPage     | `/customers` · `/[id]`                                | Who is this shopper, and should they still be able to buy?             |
| 9   | `reviews`            | Contained     | `/reviews`                                            | What is waiting for a verdict?                                         |
| 10  | `company`            | Contained     | `/company`                                            | What does the store look like to the public?                           |
| 11  | `accounts`           | MultiPage     | `/accounts` · `/[id]`                                 | Who works here, and who needs their access fixed?                      |
| 12  | `audit`              | MultiPage     | `/audit` · `/[id]`                                    | What happened, who did it, and when?                                   |
| 13  | `policy`             | MultiPage     | `/policy` · `/[permissionKey]`                        | What can this API do, and what does it cost to change?                 |

### Three corrections to the plan's module shapes

**`catalogue/taxonomy` is a ContainedModule, not MultiPage.** It is one route
with four tabs and every edit in a modal. No sub-route exists, so there is no
`pages/` folder to justify.

**`catalogue/stock` gains a second route.** A variant's ledger is paginated and
unbounded, and `DESIGN.md` Part 5F rules a paginated table out of an overlay.
It is also the thing one operator sends another ("look at what happened to this
SKU"), which is the hard deep-linkability override. So
`/catalogue/stock/[variantId]`.

**`/forgot-password` is deleted, not rewritten.** `authenticate` §1: _"There is
no registration, invitation, or forgot-password flow."_ A whole route for one
sentence is furniture. The sentence goes under the sign-in button — _"Lost your
password? The store owner can reset it."_ — and the route, page,
`forgot-password-fields`, `reset-acknowledgement`, `forgotPasswordSchema`,
`requestPasswordReset`, `useRequestPasswordReset`, `resetRequestFixture`,
`ForgotPasswordValues` and both reset constants go with it.

### No MFA challenge route

`authenticate` §3: _"you may send `otp_code` on the FIRST `login` and succeed in
one call."_ So the challenge is **a second step on `/sign-in`**, not a route: on
`AUTH_MFA_REQUIRED` the same screen reveals a 6-digit field and keeps the
credentials it already has. A route would mean carrying a password across a
navigation.

---

## 3. Session restore on boot — confirmed

The store keeps the session **in memory with no `persist`**, exactly as cloned.
Nothing about what JavaScript holds changes.

**What is added:** the gate in `layouts/admin-layout` attempts **one
`POST /auth/refresh/`** before deciding. In production the refresh credential is
an `HttpOnly` cookie the browser sends automatically, so a reload can restore
the session without the app ever being able to read it.

| Boot state                         | Screen                                       |
| ---------------------------------- | -------------------------------------------- |
| no access token, restore in flight | `BrandSplash label="Restoring your session"` |
| restore succeeded                  | the app                                      |
| restore failed / dev (no cookie)   | `replace("/sign-in")`                        |

It is a no-op in development, where the credential is in the response body and
gone on reload. **Open question 33** — confirm the production cookie behaviour at
the Phase 10 cutover; if it does not hold, the fallback is the in-memory trade we
started from, and only the splash label changes.

---

## 4. The rail — authority-aware, five groups

Grouped by **stages of the work**, not by database table.

| Group     | Rows                                                             | Icon                                                                                  |
| --------- | ---------------------------------------------------------------- | ------------------------------------------------------------------------------------- |
| —         | Overview                                                         | `GaugeIcon`                                                                           |
| Catalogue | Products · Stock · Structure                                     | `PackageIcon` · `StackIcon` · `TreeStructureIcon`                                     |
| Sales     | Orders · Customers · Reviews                                     | `ReceiptIcon` · `UsersIcon` · `StarIcon`                                              |
| Store     | Company profile                                                  | `BuildingsIcon`                                                                       |
| Platform  | Accounts _(superadmin)_ · Audit log · Policy registry · Security | `IdentificationCardIcon` · `ClockCounterClockwiseIcon` · `ScalesIcon` · `LockKeyIcon` |

- **"Structure", not "Taxonomy".** Nobody behind a counter says taxonomy.
- **Accounts is not rendered for an `admin` at all** — `useIsSuperadmin()`, not a
  disabled row. `authenticate` §7 asks for exactly this.
- **Platform is last and deliberately quiet.** It is where someone goes to answer
  a question _about the console_, not to run the store.
- A row is added **in the phase that builds its route.** A rail where ten of
  eleven rows 404 teaches the operator that the navigation lies.

---

## 5. Icons — six additive re-exports

`@peppermint/ui/icons` is curated; six concepts central to a shop have no honest
glyph in it. Each is one alphabetical `export` line (the sanctioned path —
CLAUDE.md forbids importing `@phosphor-icons/react` directly).

| Add                | For                                                  |
| ------------------ | ---------------------------------------------------- |
| `PackageIcon`      | a product                                            |
| `CubeIcon`         | a product **type** — _what kind of thing_            |
| `BarcodeIcon`      | a SKU or barcode                                     |
| `ReceiptIcon`      | an order                                             |
| `TruckIcon`        | delivery — the `shipped` status and the delivery fee |
| `DeviceMobileIcon` | a device session                                     |

### One icon per concept, for the whole app

Fixed here so two modules cannot give one concept two glyphs
(`DESIGN.md` §1.8).

| Concept                 | Icon                    |     | Concept             | Icon                     |
| ----------------------- | ----------------------- | --- | ------------------- | ------------------------ |
| Product                 | `PackageIcon`           |     | Price               | `TagIcon`                |
| Product type            | `CubeIcon`              |     | SKU / barcode       | `BarcodeIcon`            |
| Department              | `SquaresFourIcon`       |     | Count               | `HashIcon`               |
| Category                | `TreeStructureIcon`     |     | Tags                | `BookmarkSimpleIcon`     |
| Brand                   | `SealCheckIcon`         |     | Stock on hand       | `StackIcon`              |
| Attribute               | `SlidersHorizontalIcon` |     | Lifecycle status    | `PulseIcon`              |
| Attribute value         | `ListChecksIcon`        |     | Derived status      | `CircleHalfIcon`         |
| Specification           | `RowsIcon`              |     | Affirmative boolean | `CheckCircleIcon`        |
| Image                   | `ImageIcon`             |     | Featured            | `SparkleIcon`            |
| Related product         | `LinkSimpleIcon`        |     | Date                | `CalendarBlankIcon`      |
| Order                   | `ReceiptIcon`           |     | Time / last used    | `ClockIcon`              |
| Order intake channel    | `TrayIcon`              |     | Person / actor      | `UserIcon`               |
| Delivery                | `TruckIcon`             |     | Customer            | `UsersIcon`              |
| Payment                 | `CreditCardIcon`        |     | Staff account       | `IdentificationCardIcon` |
| Review / rating         | `StarIcon`              |     | Device session      | `DeviceMobileIcon`       |
| Note (customer-visible) | `ChatTextIcon`          |     | Password            | `LockKeyIcon`            |
| Note (internal)         | `NoteIcon`              |     | MFA                 | `ShieldCheckIcon`        |
| Warranty                | `ShieldIcon`            |     | Permission key      | `KeyIcon`                |
| App / origin            | `FolderIcon`            |     | Risk / blocker      | `WarningIcon`            |
| Action that happened    | `LightningIcon`         |     | Record / entity     | `FileIcon`               |
| Email                   | `EnvelopeSimpleIcon`    |     | Phone               | `PhoneIcon`              |
| Map pin                 | `MapPinIcon`            |     | Reason              | `NoteIcon`               |

Sizes snap to `design-system.md`: **12–13** inline, **14** default action, **16**
button and nav. `aria-label` on every meaningful icon.

---

## 6. Columns — derived from the common decision

Every column carries a Phosphor `icon` (framework rule). Status cells are
`statusColumn`; dates are `dateColumn` with `bsAccessor` wherever a BS twin
exists; booleans are `booleanColumn` with real words, never Yes/No.

### `/orders` — the queue

**Anchor:** the status tab strip. The queue _is_ the filter.

`Order` `ReceiptIcon` → `Customer` `UsersIcon` → `Status` `PulseIcon` →
`Payment` `CreditCardIcon` → `Total` `TagIcon` → `Items` `HashIcon` →
`Placed` `CalendarBlankIcon`(+BS) → `Channel` `TrayIcon`

Identity, then the two statuses that decide everything, then the money, then the
size, then when, then how it arrived. `order_number` leads because it is what a
customer reads down the phone — **and it is a search term, not an address**
(`orders` §9), so the row click routes by UUID and the number is only ever text.

**Filters:** status tabs (8) · payment status select (4) · `?q=`.
**No date filter exists** (open question 5) — say so under the search box rather
than shipping a picker that cannot be wired.

### `/catalogue/products`

`Product` `PackageIcon` → `Brand` `SealCheckIcon` → `Category` `TreeStructureIcon`
→ `Status` `PulseIcon` → `Variants` `HashIcon` → `Featured` `SparkleIcon` →
`Updated` `CalendarBlankIcon`

`variant_count` earns a column because **0 variants means it cannot be
published** — it is a blocker, not a statistic.

**Filters:** status · category _(includes descendants)_ · brand · `?q=` (name
**or variant SKU**) · featured.

**Row actions:** Edit · Publish · Archive · Delete _(superadmin, via
`useCanUse("inventory.product.delete")`)_.

### `/catalogue/stock` — the low-stock queue

`Product` `PackageIcon` → `Variant` `BarcodeIcon` → `On hand` `StackIcon` →
`Threshold` `HashIcon` → `Availability` `CircleHalfIcon`

Sorted lowest-first by the server. **The screen must state what it covers:**
_active variants of published products only_ — a draft's depleted variant never
appears, and an operator trusting this as the whole picture is the failure mode.

### `/catalogue/stock/[variantId]` — the ledger

`When` `CalendarBlankIcon` → `Change` _(signed, `Delta`)_ → `Reason` `PulseIcon`
→ `Reference` `HashIcon` → `Note` `NoteIcon` → `By` `UserIcon`

`Delta` carries the sign and goes red only when negative — the one place the bit
language's red already means exactly the right thing. **`created_by_username` is
null on order-driven rows: render "System", never blank.**

**No filters exist.** No `?reason=`, no date range (open question 15).

### `/customers`

`Customer` `UsersIcon` → `Email` `EnvelopeSimpleIcon` → `Phone` `PhoneIcon` →
`Access` `CheckCircleIcon` _(Active / Blocked)_ → `Last seen` `ClockIcon` →
`Joined` `CalendarBlankIcon`

`booleanColumn` labels are **Active / Blocked**, not Yes/No.

> **The status filter cannot be `booleanColumn`'s.** `statusColumn` and
> `booleanColumn` send the accessor verbatim as the param — this backend wants
> `?status=active|blocked`, not `?is_active=true`. A custom select, and **only
> the two valid values**: `customers` §9 says any other value silently means
> "all", which reads as a broken filter.

### `/reviews` — the moderation queue

`Product` `PackageIcon` → `Rating` `StarIcon` → `Review` _(title + excerpt)_ →
`Customer` `UsersIcon` → `Status` `PulseIcon` → `Edited` `NotePencilIcon` →
`Waiting since` `CalendarBlankIcon`

**Oldest first** — it is a queue, and the server already orders it that way.
`is_edited` earns a column because an edited review **re-enters `pending`**, so
it is the difference between a new opinion and a second look.

### `/accounts` — superadmin only

`Person` `IdentificationCardIcon` → `Username` `AtIcon` → `Tier` `PulseIcon` →
`Email` `EnvelopeSimpleIcon` → `Access` `CheckCircleIcon` →
`MFA` `ShieldCheckIcon` → `Must change password` `LockKeyIcon` →
`Last login` `ClockIcon`

`display_name` leads; `username` follows as the credential. The three booleans
are the whole point of the screen — _whose access is in a bad state_ — so they
are columns, not detail fields.

### `/audit`

`When` `CalendarBlankIcon`(+BS) → `App` `FolderIcon` → `Action` `LightningIcon`
→ `Actor` `UserIcon` → `Entity` `FileIcon` → `Outcome` `CheckCircleIcon`

> **No `source` column.** `audit` §9 is explicit: only `authenticate` populates
> it, so a column would be empty for every other app.
>
> **`summary` is never the sole row text.** It _"is often empty"_ (§4), so the
> `Action` cell is `action` + `entity_type`, with `summary` beneath it when
> present. A row whose only text came from `summary` would frequently be blank.

**Every filter is populated from `GET /events/facets/`** — `apps`, `actions` and
`entity_types` have no enum and **grow with the data**. One fetch per screen
load, long `staleTime`, never per keystroke.

### `/policy`

Master–detail, not a table: applications rail → permission tree grouped
app → category → permission. Each node shows `risk_level` and `is_sensitive`.

---

## 7. Form field order — by decision importance, then risk

`form-builder` finalises controls, exact order within a section, and disclosure.
This fixes the **intent**: which fields lead, how they group, and what deliberation
each group earns.

> **Superseded 2026-12-11** — the three product sections below describe the
> tabbed editor. Products are now entered and edited on one page:
> [`docs/requirements/product-editor.md`](../requirements/product-editor.md).

### Product · Basics — `/catalogue/products/new`, then the `[id]` tab

**`/new` is four fields only**, because `POST /products/` creates a draft and
everything else is a separate call against the new id. Making "new product" a
30-second act is honest about the API _and_ about the operator, who comes back
tomorrow when the photos arrive.

`name` → `slug` → `brand` → `category`

- **The category picker offers leaves only.** A structural category _silently_
  cannot hold products, and `INVENTORY_PRODUCT_CATEGORY_INVALID` is the only
  thing that would ever tell you.
- **`product_type` is shown, never set** — it is auto-copied from the category.

The `[id]` Basics tab adds, in groups: **Description** (`short_description`,
`description`) · **Commerce** (`is_featured`, `release_year`) · **Warranty**
(`warranty_months`, `warranty_note`) · **Findability** (`tags`, `meta_title`,
`meta_description`).

`tags` is bounded **≤ 20, each ≤ 30 chars, lowercased server-side**.

> **Changing the category is not an isolated Basics edit.** It re-copies
> `product_type` and is **refused while variants carry coordinates of the old
> type**. The error must deep-link to the Variants tab, because that is where
> the fix is.

### Product · Variants — an editable grid

Per row, left to right by what decides a sale:
`sku` → `name_suffix` → **coordinates (one control per variant-axis attribute)** →
`price` → `compare_at_price` → `cost_price` → `low_stock_threshold` →
`is_default` → `is_active` → `barcode` → `weight_grams`

- **The write field is `attribute_value_ids`, a flat array** — `coordinates` is
  the read shape. Sending `coordinates` would 400.
- `compare_at_price` must **exceed** `price`; `price` must be > 0.
- `stock_cached` and `availability` are **derived** — shown, never in the form.
- The first variant is forced `is_default`.

> **Axis completeness is validated client-side, and this is the most important
> guard in the build.** `inventory` §9: the server accepts a variant missing an
> axis, _"complete coordinates are a client-side authoring concern for now."_ A
> variant short one axis breaks the storefront's variant picker and **nothing on
> the admin side will ever report it.** The grid blocks the save and names the
> missing axis.

**When a delete is blocked** (`INVENTORY_VARIANT_DELETE_BLOCKED`, 409 — stock
history exists) the dialog offers **deactivate** instead. That is the real
answer, and an operator who is only told "no" will go looking for a worse one.

### Product · Specifications · Attributes · Images · Related

- **Specifications** — a repeatable **group → rows** editor, `PUT` replaces
  wholesale, `display_order` comes from array position. Catch
  `INVENTORY_PRODUCT_SPEC_DUPLICATE` (a repeated `group`+`label`) **before**
  submit; the payload is in hand.
- **Attributes** — product-level facets only. An axis value sent here is
  `INVENTORY_VARIANT_COORDINATES_INVALID`, and the message deep-links to
  Variants.
- **Images** — dropzone, JPEG/PNG/WEBP **≤ 5 MB**, `alt_text` **required**.
  **The file is immutable**: the control is _Remove_ + _Upload_, never
  "Replace". The editor sends the bearer token on image requests — an
  `is_staff` token may fetch draft bytes, which is the whole of how preview
  works. No derivatives exist, so the grid lazy-loads and constrains by CSS.
  Deleting a published product's last image returns
  `INVENTORY_PRODUCT_PUBLISH_BLOCKED` — the message says _the product would stop
  being publishable_, which is not what that code sounds like.
- **Related** — `accessory` | `similar`. Unlink is **admin-available**, not
  superadmin-gated.

### Publish — the readiness strip

A persistent strip under the header naming what publish still needs (_1 active
variant · 1 image_), so the blockers are visible **before** the button is
pressed rather than only in the dialog after.

`INVENTORY_PRODUCT_PUBLISH_BLOCKED` renders as a blocking dialog listing every
blocker with a link to the tab that owns it. The confirm says **publishing makes
the product appear on every storefront surface at once** — a cross-surface
consequence the operator cannot see from here.

### Order detail — two columns, sticky action rail

| Left — the record                                                                                                  | Right — the work _(sticky)_                       |
| ------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------- |
| Money block: `subtotal` · `delivery_fee` · **`grand_total`** · `amount_paid`, with `vat_amount` as a parenthetical | **Next step** — only the edges the machine allows |
| Frozen line items                                                                                                  | **Delivery fee** — while `pending`/`confirmed`    |
| `shipping_address` snapshot                                                                                        | **Payments** — the ledger, oldest first, + add    |
| Timeline, oldest first                                                                                             |                                                   |

**`grand_total` is the anchor.** `vat_amount` is an **informational 13/113
extraction, not tax accounting** — parenthetical, and labelled so nobody files
it. `grand_total = subtotal + delivery_fee`; VAT is not added.

- **Only reachable transitions render.** Ten edges exist; the current status
  allows one or two.
- **The cancel/return confirm names the cross-app effect:** entering `cancelled`
  or `returned` **restores every line's stock** and re-derives `payment_status`.
  Nothing on this screen would otherwise show it.
- **The transition `note` is customer-visible.** Labelled _"Note — the customer
  sees this on their order"_. There is no internal field on this endpoint.
- **The fee re-derives `payment_status`**: added after full payment, `paid`
  flips to `partial`. The field says so.
- **The payment form states its irreversibility before submit** — append-only,
  no edit, no delete, corrections are compensating records, **a negative amount
  is a refund**. `formatSignedAmount` renders the sign, red when negative.
- **A payment does not refresh the order** — transition and fee return the full
  order, payments returns only the record. It invalidates the detail query.
- `staff_note` renders **read-only**, with a line saying it is set outside the
  API. `billing_address` renders **"Same as shipping"**. Neither gets an editor.
- `placed_by_username` is null for online orders → **"Customer"**.
- A timeline row where **`from_status === to_status` is a fee change**, not a
  bogus transition. Render it as a fee event.

### Staff order placement — `/orders/new`

`customer` → `channel` → `items` → `shipping_address` → `customer_note`

- `channel` is `phone` | `walk_in` only — **`online` is checkout-only**.
- **`quantity` is bounded 1–20 per line.** The stepper clamps.
- The address is **typed inline**; the customer's saved address book is
  deliberately not consulted, so there is no "use saved address" control.
- **An out-of-stock line blocks the whole placement** and nothing is created.
  The error names the `details.sku` line.

### Company profile — `/company`

Two sections on one route, **Identity** first:

`name` → `tagline` → `description` → **logos + hero** → **Contact**
(`contact_email`, `support_email`, `phone_primary`, `phone_secondary`) →
**Place** (`address`, `latitude`, `longitude`, `traffic_note`) → **Social**
(three URLs) → **Registration** (`pan_number`)

- **`pan_number` is last and sectioned alone.** It is never public and is the
  one genuinely sensitive field here; highest-risk last (`DESIGN.md` Layer 2).
- **No "remove image" control.** Images can be replaced, never cleared.
  Logos ≤ 2 MB, hero ≤ 5 MB.
- **A replaced image keeps its path**, so the render URL is cache-busted with
  the profile's `updated_at`.
- Text is **Unicode-normalised server-side** — dirty-state compares against the
  response, not against what was typed, or accented input reads as an edit.

### Business hours — the 7-row grid

> **`weekday` is `0` = Monday … `6` = Sunday** — Python's convention, _not_
> ISO's 1–7 and **not** JavaScript's 0 = Sunday. Getting it wrong shifts the
> whole week. Converted once, at the API layer.

Seven rows, always sent whole; there is no per-day update.
`COMPANY_HOURS_INVALID` **names the weekday** — bind it to that row.

**The screen states that there is no holiday calendar**, so a festival closure
reads "open". In Nepal that is not an edge case.

### `/security` — my own account

**Profile** _(read-only)_ → **Password** → **MFA** → **Devices**

- The profile says **"An admin cannot change their own profile — ask the store
  owner."** `authenticate` §9. **No disabled inputs** implying a future save.
- Changing the password **revokes every session, including this one** — the form
  says so, and a 200 bounces to `/sign-in`. Not to `/`.
- Password rules are **rendered from `error.details.new_password` verbatim**;
  the contract deliberately does not enumerate them, so no client-side rule.
- **MFA enrolment shows the QR _and_ the secret**, because the secret is
  returned **once**. It says out loud that **there are no backup codes** and
  that losing the authenticator means a manager reset.
- **Devices are "your active devices", not a history.** Both session lists
  return active rows only, so `is_active` and the nine `revoked_reason` values
  are constants in every response. **No status column, no reason column** —
  each would hold one value and imply history that is not there.
  Columns: `Device` `DeviceMobileIcon` → `IP` → `Last used` `ClockIcon` →
  `Idle expires` → `Expires`.
- **Three revoke controls, because the endpoint has three modes:** _Sign out
  this device_ (`session_id`), _Sign out everywhere else_ (`others_only`), _Sign
  out everywhere_ (`{}`). The middle one is what a person reaches for after
  losing a laptop and the plan omits it. Revoking the current session uses
  `openReasonConfirmModal` — it signs you out.
- **Max 3 devices**, and a fourth login evicts the oldest. Stated on the screen,
  because `AUTH_DEVICE_LIMIT_REACHED` is otherwise unguessable.

### `/accounts/[id]` — and the one guided sequence

Header (name, tier, access) → **Secure this account** → Profile → Sessions →
Activity.

- **"Secure this account" is a guided sequence, not a button.**
  `authenticate` §9: _"`block`/`restore` alone **do not rotate credentials**."_
  So the panel offers **Reset password → Reset MFA** (both revoke sessions) and
  says plainly that blocking alone is not enough. The plan asks for this and it
  is the single most consequential thing on the screen.
- **A temporary password is revealed exactly once.** A one-time panel with
  copy-to-clipboard and an explicit _"you will not see this again"_ — **never a
  toast**, which can be missed, and never re-fetchable. The key is **absent**
  from the response when the server did not generate one, so the panel appears
  only when there is something to show.
- `username` and `authority_type` are **immutable** — rendered as facts, not as
  disabled inputs. There is no "change tier" action.
- **Nobody manages a superadmin**, and **self is not manageable here** (a 404).
  No control implies otherwise.

### `/catalogue` — Structure, four tabs

**Departments** · **Categories** · **Brands** · **Product types**

Every edit is a modal; all six lists are unpaginated; **none has a single-record
GET, so every form is populated from the row already in hand.**

**Categories — the tree.** The one screen that is not a flat table.

- Rebuilt from `parent` out of a flat response. Expand/collapse,
  drag-to-reorder writing `display_order`, inactive nodes dimmed.
- **A structural parent and a leaf must be visually distinct**, and this is the
  most consequential thing on the screen: a structural category _silently_
  cannot hold products. Leaves carry their bound type as a `Pill`; structural
  nodes carry nothing and read as folders.
- Depth ≤ 3; a child's department must equal its parent's.
- `INVENTORY_CATEGORY_TREE_INVALID` covers four causes with one code — the
  inline message names which, from what the form knows.
- `INVENTORY_CATEGORY_TYPE_LOCKED` once products exist.

**Product types — master–detail.** Pick a type; its attributes list inline;
expand an attribute to edit its values.

- This is what the confirmed answer buys: the axis-vs-facet decision is made
  with the type's **whole** attribute set in view. In two flat tabs it is made
  one row at a time behind two selectors.
- The attribute form **explains the pair in one line each**: **axis** → picks a
  variant; **filterable** → a storefront facet. Getting it wrong is only
  discoverable on the storefront.
- `value_type` is **immutable once any value exists**.
- `value_number` is **server-derived — never sent**.

**All eight deletes hidden, not 403'd** — `useCanUse(...)`. A `*_IN_USE` 409 is
**a blocking dialog naming what still references the row**, not a toast: the
operator has to go and detach something.

---

## 8. `/` — the Overview, and the one bold moment

Built **last**. Every figure is `meta.count` on a filtered query with
`?page_size=1` — there is **no analytics endpoint**, and fetching full pages to
count rows is the failure to avoid.

`DESIGN.md` Part 5C: a dashboard is **a signal board, not a wall of charts.**
Exceptions outrank trends.

| Region           | Content                                                                                                                           |
| ---------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| Stat tiles       | Orders needing action _(pending + confirmed + processing)_ · Unpaid or partial order value · Low-stock variants · Reviews waiting |
| `BitColumns`     | Orders per day over the window, from `placed_at`                                                                                  |
| Exception strips | Low stock → `/catalogue/stock` · Moderation → `/reviews` · Recent audit → `/audit`                                                |

**This is where the expressive moment goes**, and nowhere else
(`design-system.md` §1.4). The CRUD tables stay efficient and quiet.

`MaybeLink` for any strip whose route is not built yet — it renders as text
rather than a dead link.

**Data freshness is shown.** `DESIGN.md` Part 3, Truth: these are counts taken
at a moment, from four separate queries that do not agree with each other to the
second.

---

## 9. States — the output contract, per surface family

`DESIGN.md` Part 6. Named per family so no surface ships the happy path alone.

| State                 | List surfaces                                                                   | Detail surfaces                   | Forms                            |
| --------------------- | ------------------------------------------------------------------------------- | --------------------------------- | -------------------------------- |
| empty                 | _"No products yet"_ + the create action                                         | n/a                               | n/a                              |
| no-results            | _"No orders match these filters"_ + clear-filters                               | n/a                               | n/a                              |
| loading               | **skeleton shaped like the table**, `role="status" aria-busy` — never a spinner | skeleton                          | disabled fieldset                |
| request-failed        | inline, with **retry** — never a faded toast                                    | inline + retry                    | keeps its values, inline message |
| **out-of-range page** | **treated as empty, falls back to page 1** — the 404 is DRF, not an error       | n/a                               | n/a                              |
| permission-denied     | the row/control **is not rendered**                                             | refusal screen naming who can     | n/a                              |
| read-only             | stated in words                                                                 | `staff_note`, `/security` profile | no disabled-input theatre        |
| archived              | `archived` badge; publish offered, edit still allowed                           | same                              | n/a                              |
| pending-mutation      | the pressed control's own loading state, **never two at once**                  | same                              | submit only                      |
| conflicting-edits     | `ORDERS_ORDER_TRANSITION_INVALID` → _"someone already moved this"_ + refresh    | same                              | same                             |

**Empty and error states orient.** Never centred grey italics, never a centred
illustration (`design-system.md` §6).

---

## 10. Verify

- **Primary task walks clean.** Order arrives → queue `?status=pending` → detail
  → fee → confirm → process → ship → deliver → record cash. Eight clicks, the
  next action never scrolled away.
- **Extreme content survives.** A 70-character Devanagari-and-Latin product
  name; a 20-line order; an unbounded audit log with an empty `summary`; a
  taxonomy tree of hundreds of flat rows; zero of everything; three sessions and
  a fourth login.
- **Accessibility floor.** Status is word + colour + position, never colour
  alone. `aria-label` on every meaningful icon. Charts carry `role="img"` and a
  sentence. Reduced motion respected.
- **Squint test.** Queue → the status tabs. Order detail → `grand_total`, then
  the next-step button. Overview → the exception tiles.
- **One thing removed:** the `source` column on `/audit`, the `is_active` and
  `revoked_reason` columns on `/security`, and the BS date picker on `/audit` —
  each would have looked like diligence and been furniture.
