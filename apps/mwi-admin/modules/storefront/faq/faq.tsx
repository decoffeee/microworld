"use client";

import { useMemo } from "react";

import Link from "next/link";

import { ModalTableShell, ModuleErrorBoundary } from "@peppermint/admin";
import {
  Alert,
  Button,
  Group,
  Stack,
  Text,
  VisuallyHidden,
} from "@peppermint/ui";

import { getApiErrorMessage } from "@/lib/api";
import type { MoveDirection } from "@/lib/positions";

import { FaqForm } from "./components/faq-form";
import { listFaq, removeFaq } from "./faq.api";
import { FAQ_COLUMNS } from "./faq.columns";
import {
  FAQ_CAP,
  FAQ_CAP_REASON,
  FAQ_DESCRIPTION,
  FAQ_HEADING,
  FAQ_TABS,
  faqRefusalFor,
} from "./faq.constants";
import { FaqListContext, type FaqListContextValue } from "./faq.context";
import {
  createFaqFromForm,
  updateFaqFromForm,
  useFaqList,
  useFaqMove,
} from "./faq.hooks";
import { faqKeys } from "./faq.keys";
import type { FaqAdmin, FaqFormValues } from "./faq.types";

import "@peppermint/ui/styles/datatable.css";

const EMPTY_ROWS: FaqAdmin[] = [];

/**
 * `/storefront/faq` — the questions shoppers see, and the order they see them in.
 *
 * One route, `ModalTableShell`: the list is the page; add and edit are a modal.
 * The whole list (≤ 200) is fetched at once, so tabs, search and sort all work
 * in the browser and the ↑/↓ in the first column can swap a row with its real
 * neighbour. The shell, the order cells, the form's topic suggestions and the
 * header count share **one** query (`faqKeys.lists()`).
 *
 * ## The cap
 *
 * At 200 the Add button is removed (the shell has no "disabled" for it) and the
 * header says why. The server's own check is unlocked, so two admins can still
 * overshoot; the count is trusted, never treated as an error.
 *
 * ### Output contract
 *
 * Loading, empty, no-results and the delete confirmation belong to the shell.
 * Request-failed is the alert above it (message + Retry) as well as the shell's
 * own error state. Pending-mutation is the modal's Save, the ↑/↓ waiting, and
 * the row menu's own mutations. Permission-denied: admin and superadmin both
 * may do everything here, so there is nothing to hide. Read-only and
 * conflicting-edits are N/A — last write wins, per the contract.
 */
export function ModuleFaq() {
  const list = useFaqList();
  const rows = list.data?.rows ?? EMPTY_ROWS;
  const total = list.data?.total ?? rows.length;
  const atCap = total >= FAQ_CAP;

  const move = useFaqMove(rows);
  const { mutate: moveMutate, isPending: moving } = move;

  const context = useMemo<FaqListContextValue>(
    () => ({
      rows,
      moving,
      move: (id: string, direction: MoveDirection) =>
        moveMutate({ id, direction }),
    }),
    [rows, moving, moveMutate],
  );

  return (
    <ModuleErrorBoundary moduleName="FAQ">
      <VisuallyHidden component="h1">{FAQ_HEADING}</VisuallyHidden>
      <FaqListContext.Provider value={context}>
        <Stack gap="xs">
          {list.isError ? (
            <Alert color="red" title="The FAQ could not be loaded">
              <Group justify="space-between">
                <Text size="sm">{getApiErrorMessage(list.error)}</Text>
                <Button
                  loading={list.isFetching}
                  onClick={() => void list.refetch()}
                  size="xs"
                  variant="default"
                >
                  Retry
                </Button>
              </Group>
            </Alert>
          ) : null}

          <ModalTableShell<FaqAdmin, FaqFormValues>
            columns={FAQ_COLUMNS}
            // At the cap the Add button is removed rather than disabled.
            {...(atCap ? {} : { createFormComponent: FaqForm })}
            createModalTitle="New question"
            dataKey="rows"
            defaultPageSize={50}
            editFormComponent={FaqForm}
            editModalTitle="Edit question"
            getErrorMessage={faqRefusalFor}
            headerRight={
              <Text
                c={atCap ? "red" : "dimmed"}
                ff="var(--font-mono)"
                size="xs"
                title={atCap ? FAQ_CAP_REASON : undefined}
              >
                {total} / {FAQ_CAP}
                {atCap ? ` — ${FAQ_CAP_REASON}` : ""}
              </Text>
            }
            linkComponent={Link}
            modalWidth="lg"
            moduleInfo={{
              name: "question",
              label: FAQ_HEADING,
              description: FAQ_DESCRIPTION,
            }}
            queryGetFn={() => listFaq()}
            queryKey={faqKeys.lists()}
            searchScopeLabel="questions, answers and topics"
            tabs={FAQ_TABS}
            onCreateApi={(values) => createFaqFromForm(values)}
            onDeleteApi={(id) => removeFaq(String(id))}
            onEditApi={(values, record) => updateFaqFromForm(record.id, values)}
          />
        </Stack>
      </FaqListContext.Provider>
    </ModuleErrorBoundary>
  );
}
