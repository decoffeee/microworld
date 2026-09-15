"use client";

import { Alert, Text } from "@peppermint/ui";
import { CheckCircleIcon, WarningIcon } from "@peppermint/ui/icons";

import type { PublishReadinessStripProps } from "./PublishReadinessStrip.types";

/**
 * The persistent readiness strip — `decisions.md` §7: publish's blockers,
 * computed client-side from `variants` and `images` already on the detail,
 * shown **before** the button is pressed rather than only in the dialog
 * after `INVENTORY_PRODUCT_PUBLISH_BLOCKED`.
 *
 * N/A once `archived`: publish is not reachable from there and a strip about
 * a gate that no longer applies would be furniture.
 */
export function PublishReadinessStrip({
  blockers,
  status,
}: PublishReadinessStripProps) {
  if (status === "archived") return null;

  if (status === "published") {
    return (
      <Alert
        color="gray"
        icon={<CheckCircleIcon size={16} />}
        p="xs"
        radius="sm"
        variant="light"
      >
        <Text inherit>Published — visible on every storefront surface.</Text>
      </Alert>
    );
  }

  if (blockers.length === 0) {
    return (
      <Alert
        color="gray"
        icon={<CheckCircleIcon size={16} />}
        p="xs"
        radius="sm"
        variant="light"
      >
        <Text inherit>Ready to publish.</Text>
      </Alert>
    );
  }

  return (
    <Alert
      color="ink"
      icon={<WarningIcon size={16} />}
      p="xs"
      radius="sm"
      variant="light"
    >
      <Text inherit>Needs: {blockers.join(" · ")}.</Text>
    </Alert>
  );
}
