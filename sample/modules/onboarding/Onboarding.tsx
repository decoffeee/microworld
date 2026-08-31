"use client";

import { useCallback } from "react";
import {
  Box,
  Center,
  Group,
  Loader,
  Paper,
  Progress,
  Stack,
  Text,
  Title,
  Button,
} from "@peppermint/ui";

import { OrgContextPicker } from "@/components";
import { tokens } from "@/config/design";
import { useOrgContext } from "@/lib/orgContext";
import { useLogout } from "@/modules/auth/_shared/useLogout";
import { useOnboarding } from "./Onboarding.hooks";
import {
  NoProfileNotice,
  StepAbout,
  StepBackground,
  StepDenied,
  StepEmergencyContact,
  StepIdentity,
  StepPassword,
  StepPhoto,
  StepWorkContact,
} from "./components";
import type { OnboardingStepProps } from "./Onboarding.types";
import type { OnboardingStepId } from "./onboarding.steps";

/**
 * First-login onboarding: set a password, then fill in the essentials of the
 * employee profile the organization needs before someone starts work.
 *
 * Rendered outside the app shell, like `/password-change`, because the shell
 * itself is what redirects here.
 */
export function ModuleOnboarding() {
  const org = useOrgContext();
  const { mutate: logoutMutate } = useLogout();

  const handleComplete = useCallback(() => {
    // A full navigation rather than a router push: the shell's gate reads
    // completion on mount, and a client transition could race the invalidation
    // and bounce the user straight back here.
    window.location.href = "/dashboard";
  }, []);

  const state = useOnboarding(handleComplete);

  if (state.isLoading) {
    return (
      <Center h="100dvh" bg={tokens.paper}>
        <Loader size="sm" color="brand" />
      </Center>
    );
  }

  const body = () => {
    if (state.needsOrganization) {
      return (
        <OrgContextPicker
          contexts={org.contexts}
          active={org.active}
          onSelect={org.setActive}
          variant="blocking"
          description="You belong to more than one organization. Pick the one you're setting up your profile for."
        />
      );
    }

    if (state.hasNoProfile) {
      return (
        <NoProfileNotice
          onRetry={state.refetch}
          onSignOut={() => logoutMutate()}
        />
      );
    }

    if (state.isError) {
      return (
        <Stack align="center" gap="sm" py="xl">
          <Text fw={600}>We couldn&apos;t load your profile</Text>
          <Text size="sm" c="dimmed" ta="center" maw={360}>
            Something went wrong reaching the server. Your account is fine — try
            again in a moment.
          </Text>
          <Group gap="sm" mt="xs">
            <Button variant="light" color="brand" onClick={state.refetch}>
              Try again
            </Button>
            <Button
              variant="subtle"
              color="gray"
              onClick={() => logoutMutate()}
            >
              Sign out
            </Button>
          </Group>
        </Stack>
      );
    }

    const step = state.activeStep;
    if (!step || !state.profile) return null;

    const stepProps: OnboardingStepProps = {
      profile: state.profile,
      organizationId: state.organizationId,
      onDone: state.next,
      onDenied: state.markDenied,
    };

    if (state.deniedSteps.has(step.id)) {
      return <StepDenied step={step} onContinue={state.next} />;
    }

    const byId: Record<OnboardingStepId, React.ReactNode> = {
      password: <StepPassword onDone={state.next} />,
      identity: <StepIdentity {...stepProps} />,
      photo: <StepPhoto {...stepProps} />,
      work_contact: <StepWorkContact {...stepProps} />,
      emergency_contact: <StepEmergencyContact {...stepProps} />,
      about: <StepAbout {...stepProps} />,
      background: <StepBackground {...stepProps} />,
    };
    return byId[step.id];
  };

  const step = state.activeStep;
  const showChrome =
    !state.needsOrganization && !state.hasNoProfile && !state.isError && step;
  const progress = state.steps.length
    ? ((state.activeIndex + (step?.required ? 0 : 1)) / state.steps.length) *
      100
    : 0;

  return (
    <Center mih="100dvh" p="md" bg={tokens.paper}>
      <Paper withBorder radius="md" p="xl" maw={520} w="100%">
        <Stack gap="lg">
          <Stack gap={6}>
            <Text size="xs" tt="uppercase" fw={700} c={tokens.brand}>
              Setting up your account
            </Text>
            {showChrome && step ? (
              <>
                <Title order={2} fz="xl">
                  {step.label}
                </Title>
                <Text size="sm" c="dimmed">
                  {step.description}
                </Text>
              </>
            ) : null}
          </Stack>

          {showChrome ? (
            <Box>
              <Progress
                value={progress}
                size="xs"
                color="brand"
                aria-label={`Step ${state.activeIndex + 1} of ${state.steps.length}`}
              />
              <Group justify="space-between" mt={6}>
                <Text size="xs" c="dimmed">
                  Step {state.activeIndex + 1} of {state.steps.length}
                </Text>
                {!step?.required ? (
                  <Text size="xs" c="dimmed">
                    Optional
                  </Text>
                ) : null}
              </Group>
            </Box>
          ) : null}

          {body()}
        </Stack>
      </Paper>
    </Center>
  );
}
