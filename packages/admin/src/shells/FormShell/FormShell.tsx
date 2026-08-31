"use client";

import { Box, Container, Divider, Group, Progress, Text } from "@peppermint/ui";
import { useFormControls } from "../../wrappers/FormWrapper/FormWrapper.hooks.js";
import { FormShellFooter } from "./components/FormShellFooter/index.js";
import { FormShellHeader } from "./components/FormShellHeader/index.js";
import { FormShellStepper } from "./components/FormShellStepper/index.js";
import type { FormShellProps } from "./FormShell.types.js";
import { WarningIcon } from "@peppermint/ui/icons";

export function FormShell({
  title,
  description,
  onBack,
  submitLabel,
  headerHint,
  steps = [],
  disabledSteps = [],
  showStepper = true,
  showDirtyBanner = true,
  allowStepJump = "never",
  onStepBack,
  onStepNext,
  onCancel,
  iconActive,
  iconComplete,
  iconIncomplete,
  children,
}: FormShellProps) {
  const { completionPct, isDirty } = useFormControls();

  const hasSteps = showStepper && steps.length > 0;

  return (
    <>
      {/* Title + guarded Back button. Back confirms first when the form is dirty. */}
      <FormShellHeader
        title={title}
        description={description}
        hint={headerHint}
        onBack={onBack}
      />

      {hasSteps && (
        <Box style={{ flexShrink: 0 }} bg="gray.0">
          <FormShellStepper
            steps={steps}
            disabledSteps={disabledSteps}
            allowStepJump={allowStepJump}
            iconActive={iconActive}
            iconComplete={iconComplete}
            iconIncomplete={iconIncomplete}
          />
          <Progress
            value={completionPct === 0 ? 5 : completionPct}
            size="xs"
            animated
          />
        </Box>
      )}

      {showDirtyBanner && isDirty && (
        <Box bg="brand.3" py={6} style={{ flexShrink: 0 }}>
          <Container size="md">
            <Group gap={6} justify="center">
              <WarningIcon size={14} aria-hidden />
              <Text size="xs">You have unsaved changes</Text>
            </Group>
          </Container>
        </Box>
      )}

      <Box style={{ flex: 1, overflowY: "auto" }} py="lg">
        <Container size="md">{children}</Container>
      </Box>

      <Divider />

      <Box style={{ flexShrink: 0 }}>
        <Container size="md">
          <FormShellFooter
            steps={steps}
            submitLabel={submitLabel}
            onStepBack={onStepBack}
            onStepNext={onStepNext}
            onCancel={onCancel}
          />
        </Container>
      </Box>
    </>
  );
}
