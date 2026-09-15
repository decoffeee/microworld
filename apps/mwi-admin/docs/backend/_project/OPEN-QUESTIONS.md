# Open questions for the backend team

**Mandated by** `FRONTEND_README.md` §5: _"Collect every unknown into an
open-questions list. Seed it from each app's `INTEGRATION.md` §9 Gaps, the
project-level §10 Gaps, and the `Open questions` section of each flow file —
these are the maintainers telling you what is not pinned down. **Echo them into
your own list rather than resolving them by guessing.**"_

**Nothing here is resolved by guessing.** Where the UI had to take a position to
be buildable, the position is stated and marked **⟶ our stand**, so the answer
can overturn one decision rather than a screen.

Items **1–24** were seeded from the build plan. Items **25–29** were found during
the Phase 1b contract read and are new.

---

## Authorization — the big one

**1. Permission keys are descriptive, not enforced.** All 130 endpoints carry a
key; **no view consults one.** The real gate is `is_authenticated + is_staff`.
So every admin can do everything except the eight superadmin deletes and account
management — **including taxonomy writes that the concept drafts describe as
Admin-only**. When does enforcement land, and what is the per-tier split?
(`core` §4/§10, `inventory` §9, `orders` §9, `customers` §9, `audit` §9,
`company` §9 — every app raises it.)

**⟶ our stand:** hide by authority rather than trust the API to refuse. A control
an operator cannot use is a question they should not have been asked.

**2. The `staff` tier is locked out everywhere.** The tier was removed
2026-08-18; the concept drafts read-only customer lookup and catalogue access for
it. Is it returning? (`core` §10, `inventory` §9, `customers` §9, `company` §9.)

**3. Staff-vs-Admin distinctions the gate cannot express.** `orders` §9 names one
concretely — _who may cancel a shipped order_. `company` §9 names another: the
concept intends Staff read-only / Admin write, but **any staff account can write
the profile and read the PAN**. Both wait on question 1.

---

## Orders

**4. `staff_note` has no API write path** (`orders` §9). The field serializes on
the staff surface and is set only in Django admin. Is a write endpoint planned,
or should we drop the field from the UI?
**⟶ our stand:** render it read-only, with a line saying where it comes from.

**5. No date-range filter on either order list, and no `?fiscal_year=`**
(`orders` §9). **A fulfilment queue with no date filter is hard to operate** —
this is the gap most likely to hurt in daily use. Planned?

**6. Order numbers are not addressable** (`orders` §9). No `GET` by
`order_number`. A staff member reading a number off the phone must search for it.
Planned?

**7. No invoice or receipt render** (`orders` §9). `vat_amount` is an
informational 13/113 extraction. Will the backend produce one, or should the
admin render client-side?

**8. No delivery-fee table or zones** (`orders` §9). Flat per-order staff entry,
and adding a fee after full payment flips `paid` back to `partial`. Is a fee
table coming?

**9. No per-item returns and no partial cancellation** (`orders` §9). Whole order
only; no split shipments, no backorders. Confirmed permanent for V1?

**10. No auto-cancel of stale unpaid orders** (`orders` §9). A `pending` unpaid
order stays pending until a human acts. Intentional?

**11. `billing_address` is never captured** (`orders` §9) — always null, "same as
shipping". Will it be?
**⟶ our stand:** render "Same as shipping". Build no editor.

---

## Inventory

**12. Variant-axis coverage is not enforced on create** (`inventory` §9). _"A
variant may omit an axis… Complete coordinates are a client-side authoring
concern for now."_ A variant silently missing an axis **breaks the storefront's
variant picker, and nothing on the admin side reports it.** Should the server
enforce it?
**⟶ our stand:** validate completeness client-side. It is the single most
important guard in the build.

**13. No single-record GET for the six taxonomy resources** (`inventory` §9).
Every edit form reads from the list. Intentional permanently?

**14. Numeric attribute range filters are unimplemented** (`inventory` §9).
`value_number` exists to power them; no `?attr.<code>_min=` param does, _"despite
internal references to that prefix"_. Timeline?

**15. The stock-movement list has no filters** (`inventory` §9) — no `?reason=`,
no date range, no ordering. Planned?
**⟶ our stand:** build no filter UI that cannot be wired.

**16. Some declared `INVENTORY_*` error codes never fire** (`inventory` §9).
Missing records return generic `NOT_FOUND`; a taken SKU and a rejected image
return `VALIDATION_ERROR`. The specific constants exist and are unused. **Which
are contractual?**

**17. No image derivatives** (`inventory` §9). The stream serves the uploaded
original (≤ 5 MB) with no resize params. Is a resizing proxy expected of the
client?

---

## Company

**18. Company images cannot be cleared, only replaced** (`company` §9), and a
replaced image's old bytes remain in storage — no cleanup, no delete endpoint. Is
a delete endpoint coming?
**⟶ our stand:** render no "remove image" control.

**19. No holiday or exception calendar** (`company` §9). `is_open_now` is
weekly-schedule-versus-clock only, so **a festival closure reads "open"**. In
Nepal that is not an edge case. Planned?

**20. `pan_number` has no documented format validation.** It is a free string as
far as the contract states, and it is the one genuinely sensitive field on the
profile form. Is there a format we should enforce?

---

## Customers

**21. No admin view of a customer's wishlist or reviews** (`customers` §9).
Oversight covers profile, addresses, activity and the moderation queue only.
Deliberate?

**22. Approval moderation notes are stored but surface nowhere** (`customers`
§9). Should they?
**⟶ our stand:** label the field _"Reason (shown to the customer when
rejecting)"_.

**23. `?status=` on the admin customer list is not validated** (`customers` §9) —
a bad value silently means "all" rather than erroring. Intentional?

**24. No email verification, no password reset, and no staff-side recovery for
customers** (`customers` §9). A locked-out shopper has **no recovery path at
all**. When does the email channel land?

---

## Audit

**25. Emission is best-effort** (`audit` §9). _"A successful action may
occasionally have NO central audit event… Do NOT use the central audit as proof
that an action did or did not occur."_ Is a guaranteed-emission path planned for
high-risk actions?
**⟶ our stand:** state it on the page. An operator treating a gap as evidence is
the failure mode, and only the sentence prevents it.

**26. `audit.source` is unpopulated** except by `authenticate` (`audit` §9). Will
other apps start setting it?
**⟶ our stand:** build no column on it.

**27. `?search=` covers `summary` only**, and `summary` _"is often empty"_
(`audit` §4/§9). Will `action`, `reason` or the actor become searchable?
**⟶ our stand:** label the box "Search summaries", and never use `summary` as the
sole row text.

**28. One entity per event** (`audit` §9). An action touching two records is
recorded against one `entity_id`; a second reference is at the emitting app's
discretion inside `metadata`, **with no guaranteed key**. So a stock movement
driven by an order may not be findable from the order's timeline. Is a guaranteed
cross-reference key planned?

**29. No retention policy** (`audit` §9). Events are never deleted and a record's
timeline grows without bound. Is one planned?

---

## Identity

**30. No self-profile-edit for staff** (`authenticate` §9). `me` is read-only and
`users/<id>/*` is tier-below-only, so **an admin can change nothing about their
own profile** — not email, not phone, not display name. Planned?
**⟶ our stand:** say so on `/security`, and render no disabled inputs that imply
a future save.

**31. No MFA backup or recovery codes** (`authenticate` §9) — a deliberate
concept decision. A user who loses their authenticator needs a manager reset; a
superadmin needs shell access. Confirmed deliberate?
**⟶ our stand:** the enrollment screen says this out loud.

**32. Compromise remediation is not one call** (`authenticate` §9).
`block`/`restore` alone **do not rotate credentials**. Should there be a single
"secure this account" endpoint?
**⟶ our stand:** the account detail screen offers a guided sequence —
`reset-password` + `reset-mfa`, both of which revoke sessions.

**33. Production refresh transport** (`authenticate` §9, `core` §4). HttpOnly
cookie in production, response body in development, and **no documented refresh
transport for a non-browser production client.** Confirm the exact production
contract before the Phase 10 cutover.

---

## Deployment

**34. Base URL and CORS origins are not in the contract** (`core` §10,
`inventory` §9). Both are needed for Phase 10, and neither is resolvable from the
client side.

**35. The first account requires shell access** — `bootstrap_superadmin`
(`core` §4). Confirm who runs it and when.

---

# Found during the Phase 1b contract read — new

**36. Both session lists return active sessions only** (`authenticate` §3), so
`Session.is_active` is always `true`, `revoked_reason` always `""`, and
`revoked_at` always `null` in **every** response. The model documents **nine**
revoke reasons and **no endpoint ever returns one**.

Is a revoked-session view planned — or should those three fields come off the
read shape? As it stands a security screen cannot show a person _"you were signed
out of a device because another device took its slot"_, which is the one thing the
three-device limit makes them want to know.

**⟶ our stand:** model both lists as _"active devices"_. No `is_active` column,
no nine-badge `revoked_reason` column — both would be columns of one constant
value, implying history where there is only the present.

**37. `requires_superadmin` is not exposed by the policy registry API**
(`policy_engine` §4). `PolicyEndpoint` carries `risk_level`, `is_internal`,
`is_dependency_root` and the six retirement fields, but not
`requires_superadmin`; `PermissionTreeNode` carries `is_sensitive`, which is a
different field. The flag exists **only** in the committed
`registry_export.json` and `openapi.json`.

Should the registry API expose it? The policy screen is the one place a human
could _discover_ the superadmin-only set, and today it can only do so by joining
against a local file.

**⟶ our stand:** `lib/superadmin.ts` reads the committed `registry_export.json`,
and the policy screen cross-references it from there.

**38. The permission tree is not the endpoint inventory** (`policy_engine` §7). An
endpoint with no category mapping, or with `is_visible_in_ui = false`, is
**silently absent from the tree** while still existing in the registry. So the
tree's count can legitimately differ from the export's 130.

Confirmed intentional? If so, the tree screen should say it is a curated view.

**⟶ our stand:** never present the tree as the inventory. A total, if shown,
comes from the export.

**39. `closed_at` / `closed_at_bs` are missing from the `orders` §4 model list**
though version 1.0.1's Change History says they were _"added to the detail shapes
(was written but unreadable)"_ and §7's transition side effects stamp
`closed_at`. Present in the response, absent from the documented shape — please
confirm and fix §4.

**40. Two doc typos, reported rather than worked around**
(`core` §9: _"the code is authoritative and the doc is a bug — report it"_):

- `authenticate` §7 prints `full_name` **twice** in the account create/update
  field lists. §4 has one `full_name`.
- `audit` §4 prints `month_name` and `display` **twice** in the `created_at_bs`
  shorthand. The worked example has five keys.

**41. `authenticate` §9 still says "central audit app not built."** It ships
three endpoints and this app consumes them. The note predates the central log;
the per-account `AuthEvent` rows and the central log are different surfaces, and
the sentence now reads as though the second does not exist.

**42. `authenticate_flows.md` predates its own contract by four weeks** — flow
file 2026-07-22, `INTEGRATION.md` 1.4.0 on 2026-08-18, with a **breaking** field
rename (1.3.0, `_en` → bare) and the `staff` tier removal (1.4.0) in between.
`FRONTEND_README.md` §6 asks that this be flagged. Please re-date the flow file,
or confirm the sequence is still accurate.

**⟶ our stand:** the flow file is read for screen sequence; every field name
comes from `INTEGRATION.md` §4.

**43. There is no single-variant GET, and the stock ledger route needs one.**
Found while building Phase 4. `inventory` §8 lists exactly three stock
endpoints and none of them reads one variant, yet
`/catalogue/stock/<variantId>` is a deep-link surface — the screen one operator
sends another — and it has to render its header (product, suffix, SKU, on hand,
threshold, availability) from nothing but the id in the URL.

`GET /variants/low-stock/` cannot stand in for it: **a variant leaves that list
the moment a movement brings its stock back above the threshold**, which is
exactly the state a shared link is most likely to be opened in. So the one
source that exists is missing the variant precisely when it is needed.

Is a single-variant read endpoint planned — `GET /inventory/variants/<id>/`?

**⟶ our stand:** `stock.api.ts` carries a `getVariantSummary` whose docblock
says plainly that nothing is behind it, and the ledger renders a reduced header
when it returns nothing rather than pretending. The gap is visible in the code
instead of hidden behind a plausible-looking call, and Phase 10 cannot close it
without either a new endpoint or a different data path.

**44. `VariantAdmin` has no product back-reference.**
Both stock screens need the product's name beside a variant — a queue row of
bare suffixes and SKUs is unreadable, and the ledger header is about a product
somebody can name. §4's `VariantAdmin` carries neither `product` nor
`product_name`.

Could the low-stock list include them? It is the one list where a variant is
shown entirely out of its product's context.

**⟶ our stand:** the module types a `LowStockVariant` that adds
`product_id`/`product_name`, marked in place as **added by us, not by the
contract**, so the cutover knows it is an assumption rather than a field.
