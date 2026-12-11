"use client";

import { useModalTableShellContext } from "@peppermint/admin";
import { Button, Group, Text, Tooltip } from "@peppermint/ui";
import { PlusIcon } from "@peppermint/ui/icons";

import { CAP_REASON, HOME_SECTIONS_CAP } from "../../home-browse.constants";
import { useHomeBrowseContext } from "../../home-browse.context";
import type { HomeSectionAdmin } from "../../home-browse.types";

/**
 * The header's right slot: how many tabs the home page holds, and "Pin
 * category". It replaces the shell's Add (in the hidden toolbar) because it can
 * say *why* it is unavailable: at the cap it stays focusable (`aria-disabled`)
 * so a keyboard user reaches the tooltip, and its click does nothing.
 */
export function HomeBrowseHeaderActions() {
  const { total } = useHomeBrowseContext();
  const { openCreateModal } = useModalTableShellContext<HomeSectionAdmin>();
  const full = total >= HOME_SECTIONS_CAP;

  return (
    <Group gap="sm" wrap="nowrap">
      <Text
        aria-label={`${total} of ${HOME_SECTIONS_CAP} tabs`}
        c="dimmed"
        ff="var(--font-mono)"
        size="xs"
      >
        {total} / {HOME_SECTIONS_CAP}
      </Text>
      {full ? (
        <Tooltip label={CAP_REASON} multiline w={240} withArrow>
          <Button
            aria-disabled
            data-disabled
            leftSection={<PlusIcon size={14} />}
            size="xs"
          >
            Pin category
          </Button>
        </Tooltip>
      ) : (
        <Button
          leftSection={<PlusIcon size={14} />}
          onClick={openCreateModal}
          size="xs"
        >
          Pin category
        </Button>
      )}
    </Group>
  );
}
