"use client";

import { useAppMutation } from "@peppermint/admin";
import { useQuery, useQueryClient } from "@tanstack/react-query";

import * as api from "./customers.api";
import { customersRefusalFor } from "./customers.constants";
import { customerKeys } from "./customers.keys";
import type { BlockInput, RestoreInput } from "./customers.types";

/**
 * The customers module's data layer.
 *
 * The queue and the activity timeline both fetch through their own
 * `DataTableShell`'s `queryGetFn` — see `stock.hooks.ts`'s docblock for why
 * a paginated shell-driven read is not also wrapped in a `useQuery` here.
 * What lives in this file is the one unpaginated read (the profile) and
 * both mutations.
 */

export function useCustomer(id: string) {
  return useQuery({
    queryKey: customerKeys.detail(id),
    queryFn: () => api.getCustomer(id),
    enabled: Boolean(id),
  });
}

/**
 * Block a customer.
 *
 * §7: the response **is** the refreshed `CustomerAdminDetail` — writing it
 * straight into the detail cache avoids a round trip the contract says is
 * unnecessary. The queue is invalidated too, because `is_active` is a
 * column there.
 *
 * **No success notification.** The header's badge flips from Active to
 * Blocked and the header's own button swaps from Block to Restore — two
 * visible confirmations of an act whose consequence (every session
 * revoked) was already stated in the confirm dialogue before the press,
 * which is where `.claude/DESIGN.md` §1.10 puts it.
 */
export function useBlockCustomer(id: string) {
  const queryClient = useQueryClient();

  return useAppMutation({
    mutationFn: (input: BlockInput) => api.blockCustomer(id, input),
    errorMessage: customersRefusalFor,
    onSuccess: (customer) => {
      queryClient.setQueryData(customerKeys.detail(id), customer);
      void queryClient.invalidateQueries({ queryKey: customerKeys.lists() });
    },
  });
}

/** Restore a customer. Same response shape and the same reasoning as block. */
export function useRestoreCustomer(id: string) {
  const queryClient = useQueryClient();

  return useAppMutation({
    mutationFn: (input: RestoreInput) => api.restoreCustomer(id, input),
    errorMessage: customersRefusalFor,
    onSuccess: (customer) => {
      queryClient.setQueryData(customerKeys.detail(id), customer);
      void queryClient.invalidateQueries({ queryKey: customerKeys.lists() });
    },
  });
}
