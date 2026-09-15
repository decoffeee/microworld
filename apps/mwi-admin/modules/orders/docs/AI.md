# Orders Module AI Map

## Purpose

The screen this console exists for: what has been bought, what state it is in,
and what the shop does next about it.

Three routes — `/orders`, the queue with status tabs over all eight states;
`/orders/new`, an order taken over the counter or by phone; and `/orders/[id]`,
the workbench where an order is actually moved. `orders` is the whole contract:
six endpoints, one of which is a status transition that the backend, not this
app, decides is legal.

## Module type

`[MULTI_PAGE]`. Confirmed in `decisions.md` §2 as **two columns with a sticky
action rail** — the order is the reading and the transitions are the doing, and
neither should be able to scroll away from the other.

## Routes

| Route          | `app/` file                        | Renders           |
| -------------- | ---------------------------------- | ----------------- |
| `/orders`      | `app/(admin)/orders/page.tsx`      | `ModuleOrders`    |
| `/orders/new`  | `app/(admin)/orders/new/page.tsx`  | `ModuleOrderNew`  |
| `/orders/[id]` | `app/(admin)/orders/[id]/page.tsx` | `ModuleOrderView` |

## Files

| File                             | Holds                                                                                                                                                    |
| -------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `orders.types.ts`                | `OrderAdminRow`, `OrderAdminDetail`, `OrderItem`, `PaymentRecord`, `TimelineEntry`, the eight statuses                                                   |
| `orders.constants.ts`            | **`TRANSITIONS` — the whole status machine**, the consequence strings, `isTerminal`, `ordersRefusalFor`                                                  |
| `orders.keys.ts`                 | `createQueryKeys` × 3 — orders, order customers, order variants                                                                                          |
| `orders.api.ts`                  | The API seam. Real signatures, stubbed bodies; every function names its method, path and error codes, with a call snippet where the shape is not obvious |
| `orders.fixtures.ts`             | The stand-in server. Enforces the machine and recomputes money. Delete on go-live                                                                        |
| `orders.hooks.ts`                | `useOrderQueue`, `useOrder`, `useTransitionOrder`, `useSetDeliveryFee`, `useAddPayment`, the two searches                                                |
| `orders.columns.tsx`             | The queue's columns                                                                                                                                      |
| `orders.module.css`              | The two-column layout and the sticky rail                                                                                                                |
| `orders.tsx`                     | `/orders` — `ModuleOrders`                                                                                                                               |
| `pages/new/order-new.tsx`        | `/orders/new` — `ModuleOrderNew`                                                                                                                         |
| `pages/view/order-view.tsx`      | `/orders/[id]` — `ModuleOrderView`                                                                                                                       |
| `components/transition-panel/`   | The status machine's buttons and their confirmations                                                                                                     |
| `components/payment-panel/`      | Recording a payment or a refund                                                                                                                          |
| `components/delivery-fee-panel/` | The one editable money field on an order                                                                                                                 |
| `components/order-items/`        | The lines, read-only after placement                                                                                                                     |
| `components/order-timeline/`     | Who moved it, when, and what they said                                                                                                                   |
| `components/money-block/`        | One amount with its label, in the mono face                                                                                                              |
| `components/customer-picker/`    | The server-side customer search, used only by `/orders/new`                                                                                              |
| `components/add-item-modal/`     | The product → variant → quantity line builder                                                                                                            |

## Risks and the reasoning behind them

**1. `TRANSITIONS` is the single source of truth for what is legal, and it is a
partial record on purpose.**
A status with no entry is terminal, and `isTerminal` asks exactly that rather
than keeping a second list that can disagree. Render only the edges reachable
from the current status — a stale screen posting an outdated transition gets a
400, never a double apply, because the row is locked server-side.

**2. Every edge with an invisible side effect carries a `consequence` string,
and the confirmation shows it.**
`DESIGN.md` §1.10 asks a confirmation to explain consequences rather than ask
for certainty. Cancelling or accepting a return restores every line's stock in
another app's ledger, stamps `closed_at`, and re-derives `payment_status` —
three consequences from one button, none of them visible from this screen. The
first review checkpoint caught this string naming two of the three.

**3. The cache asymmetry is deliberate, and it is not a style choice.**
`useTransitionOrder` and `useSetDeliveryFee` write the response straight into
`orderKeys.detail(id)`, because the digest says both return the full
`OrderAdminDetail` — there is nothing left to fetch. `useAddPayment`
**invalidates** instead, because its response is one `PaymentRecord` and does
not carry the recomputed `payment_status` or `amount_paid`. Writing it into the
detail key would truncate the cached order.

**3b. Three of this module's mutations reach into other modules' caches.**
`orders` §7 and §"place" describe side effects that land outside `orders`
entirely, and a cache that does not know about them shows a stale number **as
fact**:

| Mutation                            | Also changes                                             |
| ----------------------------------- | -------------------------------------------------------- |
| transition → `cancelled`/`returned` | every line's stock, in the inventory ledger              |
| place                               | per-line stock, **and** the customer's activity timeline |

So `useTransitionOrder` invalidates `stockMovementKeys.lists()` and
`lowStockKeys.lists()` for those two statuses, and `usePlaceOrder` invalidates
those plus `customerActivityKeys.lists()`. The transition check names the two
statuses rather than calling `isTerminal` — they coincide today, but a future
terminal status that does not restore stock would make the shorthand quietly
wrong.

This is the one place `orders` imports from a sibling module (`@/modules/catalogue`,
`@/modules/customers`). It is deliberate: the alternative is each module
guessing what else might have changed, which is how the confirmation ends up
naming a consequence the screen then fails to show.

**4. Money is a decimal string, and this module never treats one as a number.**
`multiplyMoney`/`sumMoney`/`compareMoney` from `@/lib/money` do the arithmetic
in integer paisa. The draft subtotal on `/orders/new` is the only client-side
sum in the module, and it has to agree with the server's to the paisa because
an operator reads it aloud to a customer before the order exists.

**5. `/orders` reads `?q=` off the address.**
There is no per-customer order endpoint, so the customer profile links here
filtered by email, which `?q=` covers (§3). It is seeded once via
`initialSearch`, not controlled — a URL that kept overriding the search box
would be a worse bug than the one it fixed.

`useSearchParams` needs a Suspense boundary above it or the route stops
prerendering. **`app/(admin)/loading.tsx` is that boundary** — it re-exports
`BrandSplash` as the segment's fallback, and deleting it would turn `/orders`
dynamic without any error naming this as the cause. Verified by `next build`:
`/orders` is still `○ (Static)`.

**6. The queue has no "open the exact match" shortcut, and that was a confirmed
decision dropped on purpose.**
`DataTableShell` exposes its resolved rows only to its own subtree and accepts
no children, so reading them meant a second copy of the query — for a shortcut
saving one click on a row already on screen. The `order_number` cell is a link.

**7. `toRow` in the fixture lists its fields out rather than spreading.**
`OrderAdminDetail` extends `OrderAdminRow`, so a spread would satisfy the type
while handing the queue every detail-only field. A fixture more generous than
its endpoint cannot catch an over-reach before the Phase 10 cutover.

**8. Both pickers hold what was picked.**
`CustomerPicker` and `AddItemModal` scope their options to the live search, so
the selected row leaves the option list as soon as the operator searches again —
which is exactly what checking a second customer means. Each keeps the chosen
row in state and in `data`; without that the read-back line disappears while the
form quietly keeps the id.

## What not to touch

- The shape of `TRANSITIONS` — risk 1. An edge added here is an edge the
  backend has to accept.
- Any `consequence` string, without re-reading `orders` §7 — risk 2.
- The `setQueryData`-vs-`invalidate` split in `orders.hooks.ts` — risk 3.
- The paisa arithmetic — risk 4. A `Number()` on money that feeds a stored,
  sent, summed or compared value is a regression. `delivery-fee-panel`'s
  `Number(order.delivery_fee)` is not one of those: a `NumberInput` cannot hold
  a decimal string, and it round-trips through `toMoneyString`. `lib/money.ts`'s
  docblock lists all three legitimate parses.
- `initialSearch` on the queue — risk 5, and the customer profile's link
  depends on it.
- The explicit field list in `toRow` — risk 7.
- The held selection in either picker — risk 8.
