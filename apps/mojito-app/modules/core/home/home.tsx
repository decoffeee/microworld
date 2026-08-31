"use client";

import { ModuleErrorBoundary } from "@peppermint/admin";
import { Center, Text } from "@peppermint/ui";

/**
 * Home.
 *
 * The admin's landing page, and today it is one word. `Center` fills the shell's
 * main area (`100%` of it, not the viewport — the chrome above and beside it
 * already takes its share) so the word sits in the middle of the page rather
 * than at the top of an empty one.
 *
 * ### Output contract
 *
 * Every state is N/A: this page reads nothing, mutates nothing, and owns no
 * record. When it starts showing figures, that stops being true and the
 * loading / empty / request-failed states have to arrive with them.
 */
export function ModuleHome() {
  return (
    <ModuleErrorBoundary moduleName="Home">
      <Center h="100%" mih="60vh">
        <Text fw={600} size="xl">
          Home
        </Text>
      </Center>
    </ModuleErrorBoundary>
  );
}

export default ModuleHome;
