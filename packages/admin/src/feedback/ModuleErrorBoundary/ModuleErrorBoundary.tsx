"use client";

import { Component, type ErrorInfo, type ReactNode } from "react";
import { Alert, Button, Group, Stack, Text } from "@peppermint/ui";

import type {
  ModuleErrorBoundaryProps,
  ModuleErrorBoundaryState,
} from "./ModuleErrorBoundary.types.js";

function areKeysEqual(a: readonly unknown[], b: readonly unknown[]): boolean {
  return (
    a.length === b.length &&
    a.every((value, index) => Object.is(value, b[index]))
  );
}

/**
 * The module-level error boundary mandated by CLAUDE.md.
 *
 * Placed around module content — never at the app root, where one unexpected
 * render error would blank the whole shell instead of one panel.
 *
 * ```tsx
 * <ModuleErrorBoundary moduleName="grants" resetKeys={[grantId]}>
 *   <GrantsTable />
 * </ModuleErrorBoundary>
 * ```
 */
export class ModuleErrorBoundary extends Component<
  ModuleErrorBoundaryProps,
  ModuleErrorBoundaryState
> {
  override state: ModuleErrorBoundaryState = { error: null };

  static getDerivedStateFromError(error: Error): ModuleErrorBoundaryState {
    return { error };
  }

  override componentDidCatch(error: Error, info: ErrorInfo): void {
    // Never swallowed: reported to the caller and left on the console.
    this.props.onError?.(error, { componentStack: info.componentStack });
    console.error(
      `[${this.props.moduleName ?? "module"}] render error`,
      error,
      info,
    );
  }

  override componentDidUpdate(previous: ModuleErrorBoundaryProps): void {
    const { resetKeys } = this.props;
    if (!this.state.error || !resetKeys) return;
    if (!areKeysEqual(previous.resetKeys ?? [], resetKeys)) this.reset();
  }

  private reset = (): void => {
    this.setState({ error: null });
  };

  override render(): ReactNode {
    const { error } = this.state;
    const { children, fallback } = this.props;

    if (!error) return children;
    if (fallback) return fallback(error, this.reset);

    return (
      <Alert
        color="red"
        title="This section could not be loaded"
        variant="light"
      >
        <Stack gap="sm">
          <Text size="sm">{error.message}</Text>
          <Group>
            <Button size="xs" variant="light" onClick={this.reset}>
              Try again
            </Button>
          </Group>
        </Stack>
      </Alert>
    );
  }
}
