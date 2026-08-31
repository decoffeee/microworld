"use client";

import { useParams, useRouter } from "next/navigation";
import { useState } from "react";

import { FormShell, FormWrapper, ModuleErrorBoundary } from "@peppermint/admin";
import { useQuery } from "@tanstack/react-query";
import {
  Box,
  Button,
  Center,
  Group,
  Loader,
  Stack,
  Text,
  notifications,
} from "@peppermint/ui";
import { WarningIcon } from "@peppermint/ui/icons";

import {
  ComplaintFormFields,
  CredentialReveal,
  RegisterAction,
} from "../../components";
import {
  fetchComplaint,
  patchComplaintDraft,
  registerComplaint,
} from "../../registry.api";
import { registryKeys } from "../../registry.hooks";
import type {
  ComplaintDetail,
  ComplaintFormValues,
  RegisterResult,
} from "../../registry.types";
import { complaintFormSchema } from "../../registry.schema";

/**
 * Edit a complaint — and, while it is still a draft, register it.
 *
 * **The question:** is this record right, and is it ready to be made permanent?
 *
 * Two shapes behind one route, chosen by `isRegistered`:
 *
 * - **Draft** — everything editable, no revision trail, and the Register action
 *   in the header.
 * - **Registered** — the content is frozen. Only the staff summary submits, and
 *   the form says so rather than accepting keystrokes the server will reject.
 */
export function ModuleRegistryEdit() {
  const router = useRouter();
  const params = useParams<{ id: string }>();
  const id = params.id;

  // Held in state and nowhere else: this is the only copy of the credential that
  // will ever exist. Never persisted, never logged, never put in the URL.
  const [credential, setCredential] = useState<RegisterResult | null>(null);
  const [registering, setRegistering] = useState(false);

  const { data, isLoading, isError, refetch } = useQuery<ComplaintDetail>({
    queryKey: registryKeys.detail(id),
    queryFn: () => fetchComplaint(id),
    // A complaint that was just registered must be re-read rather than served
    // from cache — the content froze and the status moved underneath us.
    staleTime: 0,
  });

  if (isLoading) {
    return (
      <Center h="100%">
        <Loader size="sm" />
      </Center>
    );
  }

  if (isError || !data) {
    return (
      <Center h="100%" p="xl">
        <Stack align="center" gap="xs" maw={420}>
          <WarningIcon
            aria-hidden
            color="var(--mantine-color-red-6)"
            size={40}
            weight="duotone"
          />
          <Text size="sm" ta="center">
            Couldn’t load this complaint.
          </Text>
          <Text c="dimmed" size="xs" ta="center">
            It may have been removed, or the request failed.
          </Text>
          <Group gap="xs" mt="xs">
            <Button size="xs" variant="light" onClick={() => void refetch()}>
              Try again
            </Button>
            <Button
              size="xs"
              variant="subtle"
              onClick={() => router.push("/registry")}
            >
              Back to registry
            </Button>
          </Group>
        </Stack>
      </Center>
    );
  }

  const frozen = data.isRegistered;

  const handleRegister = async () => {
    setRegistering(true);
    try {
      setCredential(await registerComplaint(id));
    } catch (error) {
      handleRegisterFailure(error, () => void refetch());
    } finally {
      setRegistering(false);
    }
  };

  return (
    <ModuleErrorBoundary resetKeys={[id]}>
      <Box
        style={{
          display: "flex",
          flex: 1,
          flexDirection: "column",
          minHeight: 0,
        }}
      >
        <FormWrapper<ComplaintFormValues>
          hasDirtCheck
          initial={toFormValues(data)}
          validation={[complaintFormSchema]}
          finalSubmitFn={async (values) => {
            try {
              // Once frozen the server accepts only the staff summary. Sending
              // the whole object would be rejected wholesale, so the narrowing
              // happens here rather than being left to a 400.
              await patchComplaintDraft(
                id,
                frozen ? { staffSummary: values.staffSummary } : values,
              );
              notifications.show({
                color: "green",
                title: "Saved",
                message: frozen
                  ? "Staff summary updated."
                  : "Draft saved. Still editable, still unregistered.",
              });
              void refetch();
              return { ok: true };
            } catch (error) {
              return {
                ok: false,
                message:
                  error instanceof Error ? error.message : "Could not save.",
              };
            }
          }}
        >
          <FormShell
            description={
              frozen
                ? `${data.publicId} · registered ${data.registeredAtBs}`
                : "Draft — freely editable, and not yet registered."
            }
            submitLabel={frozen ? "Save staff summary" : "Save draft"}
            title={data.title || "Untitled draft"}
            onBack={() => router.push("/registry")}
          >
            <Stack gap="xl">
              {!frozen && (
                <Group justify="space-between" wrap="nowrap">
                  <Text c="dimmed" size="xs">
                    Save as often as you like — drafts leave no revision trail.
                    Registering is the step that cannot be undone.
                  </Text>
                  <RegisterAction
                    complaintTitle={data.title}
                    disabled={!data.title.trim()}
                    disabledReason="Give the complaint a title and save it before registering."
                    loading={registering}
                    onRegister={() => void handleRegister()}
                  />
                </Group>
              )}

              <ComplaintFormFields frozen={frozen} />
            </Stack>
          </FormShell>
        </FormWrapper>
      </Box>

      <CredentialReveal
        result={credential}
        onAcknowledge={() => {
          setCredential(null);
          void refetch();
        }}
      />
    </ModuleErrorBoundary>
  );
}

function toFormValues(detail: ComplaintDetail): ComplaintFormValues {
  return {
    title: detail.title,
    description: detail.description,
    staffSummary: detail.staffSummary,
    sourceChannel: detail.sourceChannel,
    sourceReference: detail.sourceReference,
    verificationNote: detail.verificationNote,
    identityMode: detail.identityMode,
    complainantName: detail.complainantName,
    complainantPhone: detail.complainantPhone,
    complainantEmail: detail.complainantEmail,
    onBehalfOf: detail.onBehalfOf,
  };
}

/**
 * The three register failures UC-002 requires be told apart.
 *
 * None of them is a retry. `already_registered` means the credential went to
 * whoever got there first; a timeout says nothing about whether it succeeded and
 * is an incident, not a button press. Every branch re-reads the complaint,
 * because the only way to learn the truth is to ask the server.
 */
function handleRegisterFailure(error: unknown, reread: () => void) {
  const message = error instanceof Error ? error.message : "";

  if (message.includes("ALREADY_REGISTERED")) {
    notifications.show({
      autoClose: false,
      color: "orange",
      title: "Already registered",
      message:
        "Someone else registered this complaint first, and the tracking credential went to them. Do not retry — reload and check the complaint.",
    });
  } else if (message.includes("RATE_LIMIT")) {
    notifications.show({
      color: "yellow",
      title: "Too many registrations",
      message: "Wait a moment and try again. Your draft is untouched.",
    });
  } else {
    notifications.show({
      autoClose: false,
      color: "red",
      title: "Registration outcome unknown",
      message:
        "The request did not complete. It may still have registered. Re-read the complaint before doing anything else — if it registered, the credential cannot be recovered and this needs escalating.",
    });
  }

  reread();
}
