import { Stack, Text, Title } from "@peppermint/ui";

/**
 * The signed-in landing page — a placeholder, deliberately.
 *
 * **Phase 8 builds the real one** (`.todo/implementation-admin.md`): stat tiles
 * for orders by status, unpaid order value, low-stock variants and the
 * moderation queue, a column chart of orders per day, and deep-link strips into
 * stock, reviews and the audit log. Every figure on it comes from `meta.count`
 * on a filtered list query, because there is no analytics endpoint — so it can
 * only be built once the lists it counts exist. It is last in the build for
 * that reason and not because it is least important.
 *
 * ## Why a placeholder at all, rather than no page
 *
 * `/` is not optional. It is where `useSignIn` lands after a successful
 * sign-in, it is the root crumb every breadcrumb trail starts from, and it is
 * the first thing anyone opening the app sees. A missing route here would make
 * a correct sign-in look like a broken one for the whole of Phases 2–7.
 *
 * So it says what it is. An empty page invites the reader to look for the thing
 * they came for; a page that names what is not built yet does not.
 *
 * ## Server Component
 *
 * No `"use client"`. It has no hooks, no handlers and no state — and it will
 * still have none of its own in Phase 8, where the dashboard's queries live in
 * the tiles and strips beneath it rather than here.
 *
 * ### Output contract
 *
 * Every state is N/A. It reads nothing, owns no record, and calls no API.
 */
export function ModuleOverview() {
  return (
    <Stack gap="lg" p="lg">
      <Title order={1}>Overview</Title>

      <Stack gap="xs" maw={520}>
        <Title order={2} size="h4">
          Nothing to show here yet
        </Title>
        <Text c="dimmed" size="sm">
          The dashboard is the last thing built, because every figure on it is a
          count taken from a list that does not exist yet. Use the navigation to
          reach the surfaces that do.
        </Text>
      </Stack>
    </Stack>
  );
}

export default ModuleOverview;
