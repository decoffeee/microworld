"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";

import { FormWrapper, ModuleErrorBoundary } from "@peppermint/admin";
import {
  Alert,
  Anchor,
  Box,
  Button,
  Center,
  Group,
  Loader,
  Skeleton,
  Stack,
  Text,
  notifications,
} from "@peppermint/ui";
import { ArrowLeftIcon, WarningIcon } from "@peppermint/ui/icons";

import { ComposeSections } from "./components";
import { queueNotification } from "./notification-compose.api";
import { EMPTY_COMPOSE_FORM } from "./notification-compose.constants";
import {
  useComplaintContext,
  useOccurrences,
  useTemplates,
} from "./notification-compose.hooks";
import { buildComposeSchema } from "./notification-compose.schema";
import type { NotificationComposeFormValues } from "./notification-compose.types";

const QUEUE_ROUTE = "/queues/notifications";

/**
 * Request a notification — UC-012.
 *
 * **The question:** does this specific event need a message sent about it, and
 * if so, exactly what does that message say?
 *
 * Reads the complaint id from `?complaint=` — this route is always arrived at
 * from a complaint's own context (the workspace, a queue row), never typed in
 * cold — and takes no props, per the module contract.
 *
 * ## Output contract
 * - **Empty** — no `?complaint=` in the URL: an explicit "no complaint
 *   specified" card, not a form bound to `undefined`.
 * - **No-results** — N/A; this is a form, not a list.
 * - **Loading** — header + card skeletons while the complaint, templates, and
 *   occurrences load together.
 * - **Request-failed (retry)** — the complaint context failed to load; retry
 *   in place, because the operator arrived here from a specific complaint and
 *   losing that context costs more than the request did.
 * - **Permission-denied** — N/A here; `AdminShell`'s route guard is the gate,
 *   not this module.
 * - **Read-only** — N/A; nothing here is ever read-only, it is either fillable
 *   or not yet ready to fill (see "no active template" inside `ComposeSections`).
 * - **Archived** — N/A; this is a compose form, not a record view.
 * - **Conflicting edits** — N/A; nothing else can be editing this draft, since
 *   it does not exist as a record until "Queue it" succeeds.
 * - **Unsaved changes** — `hasDirtCheck` on `FormWrapper` powers `FormShell`'s
 *   own Back-guard and dirty banner.
 * - **Long-running job** — N/A on this page; the detail page it lands on is
 *   the one that polls.
 */
export function ModuleNotificationCompose() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const complaintId = searchParams.get("complaint");

  const complaintQuery = useComplaintContext(complaintId);
  const templatesQuery = useTemplates();
  const occurrencesQuery = useOccurrences(complaintId);

  if (!complaintId) {
    return (
      <Stack gap="md" maw={480} p="xl">
        <Alert
          color="gray"
          icon={<WarningIcon size={16} />}
          title="No complaint specified"
          variant="light"
        >
          This page opens from a complaint’s own context — go to the complaint
          and choose “Send a notification” from there.
        </Alert>
      </Stack>
    );
  }

  const isLoading =
    complaintQuery.isLoading ||
    templatesQuery.isLoading ||
    occurrencesQuery.isLoading;
  const isError =
    complaintQuery.isError ||
    templatesQuery.isError ||
    occurrencesQuery.isError;

  if (isLoading) {
    return (
      <Stack gap="lg" p="md">
        <Skeleton height={12} width={140} />
        <Skeleton height={26} width="45%" />
        <Center mih={160}>
          <Loader aria-label="Loading the compose form" size="sm" />
        </Center>
      </Stack>
    );
  }

  if (
    isError ||
    !complaintQuery.data ||
    !templatesQuery.data ||
    !occurrencesQuery.data
  ) {
    return (
      <Stack gap="lg" maw={480} p="xl">
        <Alert
          color="red"
          icon={<WarningIcon size={16} />}
          title="Could not load this page"
          variant="light"
        >
          <Stack gap="sm">
            <Text size="sm">
              The request did not complete. Nothing has changed.
            </Text>
            <Group gap="xs">
              <Button
                size="xs"
                onClick={() => {
                  void complaintQuery.refetch();
                  void templatesQuery.refetch();
                  void occurrencesQuery.refetch();
                }}
              >
                Try again
              </Button>
              <Button
                component={Link}
                href={QUEUE_ROUTE}
                size="xs"
                variant="default"
              >
                Back to the queue
              </Button>
            </Group>
          </Stack>
        </Alert>
      </Stack>
    );
  }

  const complaint = complaintQuery.data;
  const templates = templatesQuery.data;
  const occurrences = occurrencesQuery.data;

  return (
    <ModuleErrorBoundary resetKeys={[complaintId]}>
      <Stack
        gap={0}
        style={{
          display: "flex",
          flex: 1,
          flexDirection: "column",
          minHeight: 0,
        }}
      >
        <Group p="md" pb={0}>
          <Anchor c="dimmed" component={Link} href={QUEUE_ROUTE} size="xs">
            <Group gap={4}>
              <ArrowLeftIcon size={12} />
              Notification queue
            </Group>
          </Anchor>
        </Group>

        <Box
          style={{
            display: "flex",
            flex: 1,
            flexDirection: "column",
            minHeight: 0,
          }}
        >
          <FormWrapper<NotificationComposeFormValues>
            hasDirtCheck
            initial={EMPTY_COMPOSE_FORM}
            validation={[buildComposeSchema(templates)]}
            finalSubmitFn={async (values) => {
              const template = templates.find(
                (t) =>
                  t.purpose === values.purpose &&
                  t.channel === "email" &&
                  t.isActive,
              );
              if (!template) {
                return {
                  ok: false,
                  message: "No active template for this purpose.",
                };
              }
              try {
                const event = await queueNotification(
                  complaintId,
                  values,
                  template,
                );
                notifications.show({
                  color: "green",
                  title: "Queued",
                  message:
                    "A scheduled worker sends queued messages — there is nothing to wait on here for.",
                });
                router.push(`/notifications/${event.id}`);
                return { ok: true };
              } catch (error) {
                return {
                  ok: false,
                  message:
                    error instanceof Error
                      ? error.message
                      : "Could not queue this.",
                };
              }
            }}
          >
            <ComposeSections
              complaintContext={complaint}
              occurrences={occurrences}
              templates={templates}
              onBack={() => router.push(QUEUE_ROUTE)}
            />
          </FormWrapper>
        </Box>
      </Stack>
    </ModuleErrorBoundary>
  );
}
