"use client";

import { useCallback, useEffect, useMemo, useRef } from "react";
import { useQuery, keepPreviousData } from "@tanstack/react-query";
import { useStore } from "zustand/react";
import { useDebouncedValue } from "@peppermint/ui";
import {
  DataTableDataContext,
  DataTableStoreContext,
} from "./DataTableWrapper.context.js";
import { createTableStore } from "./DataTableWrapper.store.js";
import {
  clientFilter,
  clientPaginate,
  clientSearch,
  clientSort,
  getNestedValue,
} from "./DataTableWrapper.utils.js";
import type {
  DataTableDataContextValue,
  DataTableStoreContextValue,
  DataTableWrapperProps,
  DensitySize,
  FilterState,
  PaginationMeta,
  QueryParams,
} from "./DataTableWrapper.types.js";

// Stable empty-filters reference fed to useDebouncedValue in client mode (see below).
const EMPTY_FILTERS: FilterState = {};

export function DataTableWrapper<T = unknown>({
  queryKey,
  queryGetFn,
  dataKey,
  paginationKey,
  enableServerQuery = false,
  initialSearch,
  defaultPageSize = 20,
  staleTime,
  debounceMs = 300,
  forceFilters,
  persistence,
  onError,
  children,
}: DataTableWrapperProps) {
  // Store created once at mount via lazy ref guard — avoids useState double-render
  const storeRef = useRef<ReturnType<typeof createTableStore> | null>(null);
  if (storeRef.current === null) {
    storeRef.current = createTableStore({ defaultPageSize });
  }
  const store = storeRef.current;

  // Seeds the search box from a deep link. Deliberately an effect rather than a
  // store initial value: `DataTableShellTabSync` resets the store in its own
  // mount effect, and child effects run before the parent's — a store-level
  // default would be wiped before first paint. Mount-only by design (see prop doc).
  useEffect(() => {
    if (initialSearch) {
      store.getState().setSearch(initialSearch);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Prop refs — props read inside callbacks captured here to avoid stale closures
  // without expanding useCallback/useMemo dependency arrays
  const queryGetFnRef = useRef(queryGetFn);
  queryGetFnRef.current = queryGetFn;
  const dataKeyRef = useRef(dataKey);
  dataKeyRef.current = dataKey;
  const paginationKeyRef = useRef(paginationKey);
  paginationKeyRef.current = paginationKey;
  const forceFiltersRef = useRef(forceFilters);
  forceFiltersRef.current = forceFilters;
  const onErrorRef = useRef(onError);
  onErrorRef.current = onError;

  // Parsed query key — normalize from string or array, stable as long as the queryKey doesn't change.
  // (typeof-narrow rather than Array.isArray, which doesn't narrow readonly arrays.)
  const parsedKey = useMemo(() => {
    if (typeof queryKey !== "string") {
      return queryKey;
    }
    return queryKey.split(".");
  }, [queryKey]);

  // Subscribe to query-relevant store slices.
  // useStore from zustand/react wires the React subscription so the component
  // re-renders when these values change, giving React Query a new key.
  const page = useStore(store, (s) => s.page);
  const pageSize = useStore(store, (s) => s.pageSize);
  const search = useStore(store, (s) => s.search);
  const sort = useStore(store, (s) => s.sort);
  const filters = useStore(store, (s) => s.filters);

  // Debounced search and filters for the React Query key. The store updates
  // immediately (so a search input stays snappy) but the query only fires after
  // debounceMs. Debounce is only *consumed* when enableServerQuery is true (client
  // filtering runs against the live value); isDebouncing is derived as the lag
  // between live and debounced values.
  // Feed stable constants in client mode so no debounce timer churns when the
  // debounced values are never consumed.
  const [debouncedSearch] = useDebouncedValue(
    enableServerQuery ? search : "",
    debounceMs,
  );
  const [debouncedFilters] = useDebouncedValue(
    enableServerQuery ? filters : EMPTY_FILTERS,
    debounceMs,
  );
  const isDebouncing =
    enableServerQuery &&
    (debouncedSearch !== search || debouncedFilters !== filters);

  // Rehydrate persisted UI preferences from localStorage on mount
  useEffect(() => {
    if (!persistence) return;
    const key = persistence.storageKey ?? queryKey;
    const targets = persistence.persist ?? [
      "columnVisibility",
      "columnOrder",
      "density",
    ];
    try {
      const raw = localStorage.getItem(`dtw:${key}`);
      if (!raw) return;
      const saved = JSON.parse(raw) as Record<string, unknown>;
      if (targets.includes("columnVisibility") && saved.columnVisibility) {
        store.setState({
          columnVisibility: saved.columnVisibility as Record<string, boolean>,
        });
      }
      if (targets.includes("columnOrder") && Array.isArray(saved.columnOrder)) {
        store.setState({ columnOrder: saved.columnOrder as string[] });
      }
      if (targets.includes("density") && saved.density) {
        store.setState({ density: saved.density as DensitySize });
      }
    } catch {
      // Corrupted localStorage — silently ignore, defaults apply
    }
    // Run once on mount only
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Persist UI preferences to localStorage whenever they change
  const columnVisibility = useStore(store, (s) => s.columnVisibility);
  const columnOrder = useStore(store, (s) => s.columnOrder);
  const density = useStore(store, (s) => s.density);

  useEffect(() => {
    if (!persistence) return;
    const key = persistence.storageKey ?? queryKey;
    const targets = persistence.persist ?? [
      "columnVisibility",
      "columnOrder",
      "density",
    ];
    try {
      const toSave: Record<string, unknown> = {};
      if (targets.includes("columnVisibility"))
        toSave.columnVisibility = columnVisibility;
      if (targets.includes("columnOrder")) toSave.columnOrder = columnOrder;
      if (targets.includes("density")) toSave.density = density;
      localStorage.setItem(`dtw:${key}`, JSON.stringify(toSave));
    } catch {
      // localStorage unavailable (SSR, private mode quota exceeded) — silently ignore
    }
  }, [columnVisibility, columnOrder, density, persistence, queryKey]);

  // sort is stringified in the key — RQ uses === for comparison, and array/object
  // references always differ even when content is the same.
  const sortKey = JSON.stringify(sort);
  const activeSearch = enableServerQuery ? debouncedSearch : search;
  const activeFilters = enableServerQuery ? debouncedFilters : filters;
  const filtersKey = JSON.stringify(activeFilters);
  // `forceFilters` is read fresh from a ref inside queryFn (so its identity churning
  // on every render doesn't force a refetch), but that means a genuine *value* change
  // — e.g. a deep-linked id in the URL going from A to B — must still bust the cache.
  // Stringify it into the key exactly like the user-editable filters above; omitted
  // (`undefined`) callers are unaffected since JSON.stringify(undefined) is stable.
  const forceFiltersKey = JSON.stringify(forceFilters);

  const fullQueryKey = enableServerQuery
    ? [
        ...parsedKey,
        page,
        pageSize,
        activeSearch,
        sortKey,
        filtersKey,
        forceFiltersKey,
      ]
    : parsedKey;

  const {
    data: rawData,
    isLoading,
    isFetching,
    isError,
    error,
    refetch,
  } = useQuery({
    queryKey: fullQueryKey,
    queryFn: async () => {
      const params: QueryParams | undefined = enableServerQuery
        ? {
            page,
            pageSize,
            search: debouncedSearch,
            sort,
            filters: { ...debouncedFilters, ...forceFiltersRef.current },
          }
        : undefined;
      return queryGetFnRef.current(params);
    },
    staleTime,
    // Hold the previous page's rows while the next page loads so server-mode
    // pagination doesn't flash empty on every page change.
    placeholderData: keepPreviousData,
  });

  // Surface query errors via onError from an effect (never during render — that
  // double-fires under StrictMode) and hand the caller the real error, not a
  // synthetic one, so a field-level message can be shown. A transition ref keeps
  // this to one fire per error episode, so a failed manual refetch (isError stays
  // true with a new Error instance) doesn't re-notify.
  const wasError = useRef(false);
  useEffect(() => {
    if (isError && !wasError.current) {
      wasError.current = true;
      onErrorRef.current?.(
        error instanceof Error
          ? error
          : new Error("DataTableWrapper query failed"),
      );
    } else if (!isError) {
      wasError.current = false;
    }
  }, [isError, error]);

  /**
   * The rows.
   *
   * Three accepted shapes, in order:
   *
   * 1. `dataKey` set — follow the dot path, wherever the payload puts them.
   * 2. A bare array — the simplest endpoint there is.
   * 3. **`{ rows, total }`** — the shape `createResourceApi.list` returns.
   *
   * The third is not a convenience. `createResourceApi` is this package's own
   * data primitive and `DataTableShell` is its own list surface; requiring a
   * `dataKey` to join them made the two halves of one framework fail to
   * compose, and the failure was silent — an empty table with a real query
   * behind it, no error, no warning, nothing to debug against. Every list in
   * the first app to use both shipped blank because of it.
   */
  const allRows = useMemo(() => {
    if (!rawData) return [] as T[];

    if (dataKeyRef.current) {
      const extracted = getNestedValue(rawData, dataKeyRef.current);
      return Array.isArray(extracted) ? (extracted as T[]) : ([] as T[]);
    }

    if (Array.isArray(rawData)) return rawData as T[];

    const rows = (rawData as { rows?: unknown }).rows;
    return Array.isArray(rows) ? (rows as T[]) : ([] as T[]);
  }, [rawData]);

  /**
   * The server-reported total.
   *
   * `paginationKey` points at an object carrying `total`; without one, a root
   * level `total` is read directly — again the `{ rows, total }` shape, so the
   * count and the rows come from the same place rather than the count silently
   * reading zero while rows render.
   */
  const serverTotal = useMemo(() => {
    if (!rawData) return 0;

    const meta = paginationKeyRef.current
      ? getNestedValue(rawData, paginationKeyRef.current)
      : rawData;

    if (
      meta != null &&
      typeof meta === "object" &&
      "total" in (meta as object)
    ) {
      return Number((meta as Record<string, unknown>).total) || 0;
    }
    return 0;
  }, [rawData]);

  // Client-side processing pipeline — search → filter → sort → paginate.
  // Uses live (non-debounced) values so local filtering feels instant.
  const processedRows = useMemo<T[]>(() => {
    if (enableServerQuery) return allRows;
    return clientSort(
      clientFilter(clientSearch(allRows, search), filters),
      sort,
    );
  }, [allRows, enableServerQuery, search, filters, sort]);

  const rows = useMemo<T[]>(() => {
    if (enableServerQuery) return allRows;
    return clientPaginate(processedRows, page, pageSize);
  }, [processedRows, enableServerQuery, allRows, page, pageSize]);

  const total = enableServerQuery ? serverTotal : processedRows.length;

  const paginationMeta = useMemo<PaginationMeta>(
    () => ({
      page,
      pageSize,
      total,
      totalPages: Math.max(Math.ceil(total / pageSize), 1),
    }),
    [page, pageSize, total],
  );

  const stableRefetch = useCallback(() => {
    void refetch();
  }, [refetch]);

  const dataValue = useMemo<DataTableDataContextValue<T>>(
    () => ({
      rows,
      total,
      isLoading,
      isFetching,
      isDebouncing,
      isError,
      refetch: stableRefetch,
      paginationMeta,
    }),
    [
      rows,
      total,
      isLoading,
      isFetching,
      isDebouncing,
      isError,
      stableRefetch,
      paginationMeta,
    ],
  );

  // storeValue is stable — only the store ref and static parsed key are passed.
  // Consumers subscribe to specific slices via useTableStore(), not this context value.
  const storeValue = useMemo<DataTableStoreContextValue>(
    () => ({ store, parsedQueryKey: parsedKey }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );

  return (
    <DataTableDataContext.Provider value={dataValue}>
      <DataTableStoreContext.Provider value={storeValue}>
        {children}
      </DataTableStoreContext.Provider>
    </DataTableDataContext.Provider>
  );
}
