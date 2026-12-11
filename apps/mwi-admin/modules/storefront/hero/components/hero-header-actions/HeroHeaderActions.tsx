"use client";

import { useModalTableShellContext } from "@peppermint/admin";
import { Button, Group, Text, Tooltip } from "@peppermint/ui";
import { PlusIcon } from "@peppermint/ui/icons";

import { CAP_REASON, HERO_CAP } from "../../hero.constants";
import { useHeroContext } from "../../hero.context";
import type { HeroSlideAdmin } from "../../hero.types";

/**
 * The header's right slot: how full the home page is, and Add.
 *
 * The shell's own Add button lives in the toolbar this module hides, so this one
 * replaces it — and unlike the shell's, it can say *why* it is unavailable. At
 * the cap it stays focusable (`aria-disabled`, not `disabled`) so a keyboard
 * user reaches the tooltip, and its click does nothing.
 */
export function HeroHeaderActions() {
  const { total } = useHeroContext();
  const { openCreateModal } = useModalTableShellContext<HeroSlideAdmin>();
  const full = total >= HERO_CAP;

  return (
    <Group gap="sm" wrap="nowrap">
      <Text
        aria-label={`${total} of ${HERO_CAP} slides`}
        c="dimmed"
        ff="var(--font-mono)"
        size="xs"
      >
        {total} / {HERO_CAP}
      </Text>
      {full ? (
        <Tooltip label={CAP_REASON} multiline w={240} withArrow>
          <Button
            aria-disabled
            data-disabled
            leftSection={<PlusIcon size={14} />}
            size="xs"
          >
            Add slide
          </Button>
        </Tooltip>
      ) : (
        <Button
          leftSection={<PlusIcon size={14} />}
          onClick={openCreateModal}
          size="xs"
        >
          Add slide
        </Button>
      )}
    </Group>
  );
}
