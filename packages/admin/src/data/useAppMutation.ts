"use client";

import {
  useMutation,
  useQueryClient,
  type QueryKey,
  type UseMutationOptions,
  type UseMutationResult,
} from "@tanstack/react-query";
import { getApiErrorMessage } from "@peppermint/api-client";
import { notifications } from "@peppermint/ui";

export interface AppMutationSetup {
  /**
   * Turns a thrown error into the message shown in the notification.
   * Defaults to `getApiErrorMessage` from @peppermint/api-client.
   */
  getErrorMessage?: (error: unknown) => string;
  /** Notification title used for failures. Defaults to `"Something went wrong"`. */
  errorTitle?: string;
  /** Notification title used for successes. Defaults to `"Done"`. */
  successTitle?: string;
}

let setup: Required<AppMutationSetup> = {
  getErrorMessage: (error) => getApiErrorMessage(error),
  errorTitle: "Something went wrong",
  successTitle: "Done",
};

/**
 * Registers app-wide mutation defaults. Call once at boot, next to
 * `configureApiClient`.
 */
export function configureAppMutations(config: AppMutationSetup): void {
  setup = { ...setup, ...config };
}

export interface AppMutationOptions<
  TData,
  TError,
  TVariables,
  TContext,
> extends Omit<
  UseMutationOptions<TData, TError, TVariables, TContext>,
  "mutationFn"
> {
  mutationFn: (variables: TVariables) => Promise<TData>;
  /** Shown as a success notification. Omit for a silent success. */
  successMessage?: string | ((data: TData, variables: TVariables) => string);
  /** Overrides the resolved error message. Omit to use the app's resolver. */
  errorMessage?: string | ((error: TError, variables: TVariables) => string);
  /** Query keys invalidated after a success — use the array-form key factories. */
  invalidateKeys?: QueryKey[];
}

/**
 * `useMutation` + notification + cache invalidation in one call.
 *
 * Replaces the hand-written trio every module used to repeat. User-supplied
 * `onSuccess` / `onError` still run, after the notification and invalidation.
 *
 * ```ts
 * const { mutate, isPending } = useAppMutation({
 *   mutationFn: (values: GrantFormValues) => grantApi.create(values),
 *   successMessage: "Grant created.",
 *   invalidateKeys: [grantKeys.lists()],
 * });
 * ```
 */
export function useAppMutation<
  TData = unknown,
  TError = unknown,
  TVariables = void,
  TContext = unknown,
>(
  options: AppMutationOptions<TData, TError, TVariables, TContext>,
): UseMutationResult<TData, TError, TVariables, TContext> {
  const queryClient = useQueryClient();
  const {
    successMessage,
    errorMessage,
    invalidateKeys,
    onSuccess,
    onError,
    ...rest
  } = options;

  return useMutation<TData, TError, TVariables, TContext>({
    ...rest,

    // Callbacks forward every argument they were handed rather than a fixed
    // list, so a React Query signature change can't silently drop one.
    onSuccess: (...args) => {
      const [data, variables] = args;

      for (const key of invalidateKeys ?? []) {
        void queryClient.invalidateQueries({ queryKey: key });
      }

      if (successMessage) {
        notifications.show({
          color: "green",
          title: setup.successTitle,
          message:
            typeof successMessage === "function"
              ? successMessage(data, variables)
              : successMessage,
        });
      }

      return onSuccess?.(...args);
    },

    onError: (...args) => {
      const [error, variables] = args;

      const message =
        typeof errorMessage === "function"
          ? errorMessage(error, variables)
          : (errorMessage ?? setup.getErrorMessage(error));

      notifications.show({ color: "red", title: setup.errorTitle, message });

      return onError?.(...args);
    },
  });
}
