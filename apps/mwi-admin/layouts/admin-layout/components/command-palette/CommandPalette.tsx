"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import { useQueries } from "@tanstack/react-query";

import { Loader, Spotlight, Text, useDebouncedValue } from "@peppermint/ui";
import {
  MagnifyingGlassIcon,
  PackageIcon,
  ReceiptIcon,
  UsersIcon,
} from "@peppermint/ui/icons";

import { listCustomers } from "@/modules/customers";
import { listProducts } from "@/modules/catalogue";
import { listOrders } from "@/modules/orders";

import type { CommandHit } from "./command-palette.types";

/** Enough to choose from, few enough to read without scrolling. */
const HITS_PER_KIND = 5;

/**
 * `?q=` needs two characters on some endpoints and is wasted on one. Below this
 * the palette shows the static destinations instead of searching.
 */
const MIN_QUERY = 2;

const ICON_SIZE = 14;

/**
 * Cmd/Ctrl-K — find a record by name, number or person.
 *
 * ## Why a palette at all
 *
 * The three things an operator looks up all day are a product, an order and a
 * customer, and each lives behind a different list screen with a different
 * search box. Getting to a known order today means: rail → Orders → type in the
 * toolbar → click the row. The palette makes that one keystroke and one type,
 * from wherever they already are — which is usually in the middle of something
 * else, with a customer on the phone.
 *
 * ## It searches the same `?q=` the lists do, and nothing more
 *
 * Three endpoints, three requests, run together. **No new endpoint and no
 * client-side index**: products `?q=` covers name and SKU, orders `?q=` covers
 * order number, customer email and customer name, and customers `?q=` covers
 * name, email and phone. Anything the palette appears to know, a list screen
 * knows too — so a hit here is always reproducible there, which matters the
 * first time somebody doubts it.
 *
 * ## Each search fails alone, and a failure is silent
 *
 * `useQueries` keeps the three independent. A palette is a shortcut, not a
 * screen: if the customer search is down, the products and orders still list,
 * and the absence of a customers group is the right amount of noise. An error
 * banner inside a palette would be a dead end in a control the operator opened
 * to go somewhere.
 *
 * ## Below two characters it offers destinations, not results
 *
 * A one-character query matches most of the shop and tells nobody anything. So
 * the empty and near-empty state lists the screens themselves — which is also
 * what makes the palette usable as navigation rather than only as search.
 *
 * ### Output contract
 *
 * Loading is a spinner in the input's right section, because a partial
 * result list is otherwise indistinguishable from a finished one. Empty is
 * `nothingFound`, and it distinguishes "type more" from "nothing matched".
 * Request-failed is deliberately invisible per the paragraph above.
 * Permission-denied is N/A — all three searches are `is_staff`, and the one
 * superadmin-only screen (`/accounts`) is deliberately **not** searchable here,
 * so the palette cannot become a way to discover it.
 */
export function CommandPalette() {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [debounced] = useDebouncedValue(query.trim(), 250);

  const enabled = debounced.length >= MIN_QUERY;

  const [products, orders, customers] = useQueries({
    queries: [
      {
        queryKey: ["command-palette", "products", debounced],
        queryFn: () =>
          listProducts({
            page: 1,
            pageSize: HITS_PER_KIND,
            filters: { q: debounced },
          }),
        enabled,
      },
      {
        queryKey: ["command-palette", "orders", debounced],
        queryFn: () => listOrders(1, HITS_PER_KIND, { q: debounced }),
        enabled,
      },
      {
        queryKey: ["command-palette", "customers", debounced],
        queryFn: () => listCustomers(1, HITS_PER_KIND, { q: debounced }),
        enabled,
      },
    ],
  });

  const productHits: CommandHit[] = (products?.data?.rows ?? []).map((row) => ({
    id: row.id,
    label: row.name,
    detail: `${row.brand_name} · ${row.category_name}`,
    href: `/catalogue/products/${row.id}`,
  }));

  const orderHits: CommandHit[] = (orders?.data?.rows ?? []).map((row) => ({
    id: row.id,
    label: row.order_number,
    detail: `${row.customer_name} · ${row.status.replace(/_/g, " ")}`,
    href: `/orders/${row.id}`,
  }));

  const customerHits: CommandHit[] = (customers?.data?.rows ?? []).map(
    (row) => ({
      id: row.id,
      label: row.name,
      detail: row.email,
      href: `/customers/${row.id}`,
    }),
  );

  const searching = enabled
    ? [products, orders, customers].some((query) => query?.isFetching)
    : false;

  const go = (href: string) => {
    setQuery("");
    router.push(href);
  };

  return (
    <Spotlight.Root
      onQueryChange={setQuery}
      onSpotlightClose={() => setQuery("")}
      query={query}
      scrollable
      shortcut={["mod + K", "mod + P"]}
    >
      <Spotlight.Search
        leftSection={<MagnifyingGlassIcon size={16} />}
        placeholder="Find a product, an order or a customer"
        // A spinner in the input, not only in the empty slot. Three searches
        // land at three different moments, so a result list can be on screen
        // and still be incomplete — without this the operator cannot tell a
        // finished search from one that is still arriving, and would read a
        // partial list as the whole answer.
        rightSection={searching ? <Loader size="xs" /> : undefined}
      />

      <Spotlight.ActionsList>
        {enabled ? (
          <>
            <HitGroup
              hits={productHits}
              icon={<PackageIcon size={ICON_SIZE} />}
              label="Products"
              onGo={go}
            />
            <HitGroup
              hits={orderHits}
              icon={<ReceiptIcon size={ICON_SIZE} />}
              label="Orders"
              onGo={go}
            />
            <HitGroup
              hits={customerHits}
              icon={<UsersIcon size={ICON_SIZE} />}
              label="Customers"
              onGo={go}
            />
          </>
        ) : (
          <Spotlight.ActionsGroup label="Go to">
            {DESTINATIONS.map((destination) => (
              <Spotlight.Action
                key={destination.href}
                label={destination.label}
                onClick={() => go(destination.href)}
              />
            ))}
          </Spotlight.ActionsGroup>
        )}

        <Spotlight.Empty>
          <Text c="dimmed" size="sm">
            {searching
              ? "Searching…"
              : enabled
                ? "Nothing matches that."
                : `Type at least ${MIN_QUERY} characters.`}
          </Text>
        </Spotlight.Empty>
      </Spotlight.ActionsList>
    </Spotlight.Root>
  );
}

/**
 * One kind's hits, or nothing at all.
 *
 * A group with no rows is not rendered — an empty "Customers" heading in a list
 * of results reads as a failed search for customers specifically, when usually
 * it just means this query was not about a person.
 */
function HitGroup({
  label,
  icon,
  hits,
  onGo,
}: {
  label: string;
  icon: React.ReactNode;
  hits: CommandHit[];
  onGo: (href: string) => void;
}) {
  if (hits.length === 0) return null;

  return (
    <Spotlight.ActionsGroup label={label}>
      {hits.map((hit) => (
        <Spotlight.Action
          description={hit.detail}
          key={hit.id}
          label={hit.label}
          leftSection={icon}
          onClick={() => onGo(hit.href)}
        />
      ))}
    </Spotlight.ActionsGroup>
  );
}

/**
 * Where to go when there is nothing to search for yet.
 *
 * **`/accounts` is deliberately absent.** It is superadmin-only, the rail
 * already hides it, and listing it here for everybody would undo that — the
 * palette would become the way an `admin` discovers a screen they cannot open.
 * `/security` is every account's own, so it belongs.
 */
const DESTINATIONS = [
  { label: "Overview", href: "/" },
  { label: "Products", href: "/catalogue/products" },
  { label: "Stock", href: "/catalogue/stock" },
  { label: "Structure", href: "/catalogue" },
  { label: "Orders", href: "/orders" },
  { label: "Take an order", href: "/orders/new" },
  { label: "Customers", href: "/customers" },
  { label: "Reviews", href: "/reviews" },
  { label: "Company profile", href: "/company" },
  { label: "Audit log", href: "/audit" },
  { label: "Policy registry", href: "/policy" },
  { label: "Security", href: "/security" },
];
