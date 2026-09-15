"use client";

/*
 * One stylesheet, from the wrapper. `@peppermint/ui/styles.css` bundles core,
 * dates, notifications, nprogress and spotlight — the heavy domains (carousel,
 * charts, editor, dropzone) ship their own under `@peppermint/ui/styles/<domain>.css`
 * and are imported only by the route that uses them.
 */
import "@peppermint/ui/styles.css";

import "@/public/global.css";

import { useState } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  MantineProvider,
  ModalsProvider,
  NavigationProgress,
  Notifications,
  mantineHtmlProps,
} from "@peppermint/ui";

import { configThemeMantine } from "@/config/theme";

import { AppSession } from "./AppSession";

/**
 * The app's single provider tree.
 *
 * `MantineProvider` takes this app's own theme rather than the shared Peppermint
 * one — the storefront's identity is its type and colour, and it is not an admin
 * surface. The wrapper is the door to Mantine here, not to the design system.
 */
export function LayoutApp({ children }: { children: React.ReactNode }) {
  /**
   * One client for the life of the app.
   *
   * `useState` with an initialiser, not a bare `new QueryClient()`: the latter
   * constructs a fresh client on every render and throws the whole cache away with
   * it, so nothing is ever served from cache and every navigation refetches.
   */
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            /*
             * The public catalogue shares a 120/min **per-IP** budget across every
             * visitor behind one NAT, so refetching on every window focus is a real
             * cost for no benefit on a storefront — prices do not move that fast.
             * Surfaces that need freshness ask for it themselves.
             */
            refetchOnWindowFocus: false,
            staleTime: 30_000,
            /*
             * Retrying a 4xx cannot help: a 404 is a missing product, a 400 is a
             * malformed filter, and a 401 is already handled by the interceptor's
             * single-flight refresh. Only transport and 5xx failures are worth a
             * second attempt.
             */
            retry: (failureCount, error) => {
              const status = (error as { status?: number } | null)?.status;
              if (status && status >= 400 && status < 500) return false;
              return failureCount < 2;
            },
          },
        },
      }),
  );

  return (
    <html lang="en" {...mantineHtmlProps}>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          rel="preconnect"
          href="https://fonts.gstatic.com"
          crossOrigin="anonymous"
        />
        <link
          href="https://fonts.googleapis.com/css2?family=Stack+Sans+Headline:wght@200..700&family=Stack+Sans+Notch:wght@200..700&family=Stack+Sans+Text:wght@200..700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body>
        <QueryClientProvider client={queryClient}>
          <MantineProvider theme={configThemeMantine}>
            <ModalsProvider>
              {/* Top-right, so it never covers the cart or checkout actions. */}
              <Notifications position="top-right" limit={3} />
              <NavigationProgress />
              <AppSession />
              {children}
            </ModalsProvider>
          </MantineProvider>
        </QueryClientProvider>
      </body>
    </html>
  );
}
