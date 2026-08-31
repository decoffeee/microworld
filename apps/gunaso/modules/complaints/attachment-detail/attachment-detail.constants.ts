import { adminConsoleFileUrl } from "@/config/console";

import type { AccessEventKind, ScanVerdict } from "./attachment-detail.types";

/** Preview tokens are reusable for this long — see `AccessToken` for why. */
export const PREVIEW_TOKEN_TTL_SECONDS = 120;

/** Labels for "Who has touched this file" — one word per `AccessEventKind`. */
export const ACCESS_EVENT_LABELS: Record<AccessEventKind, string> = {
  upload: "upload",
  link_created: "link created",
  quarantine_opened: "quarantine opened",
  preview: "preview",
  preview_failed: "preview failed",
  download: "download",
  download_failed: "download failed",
  released_over_infected: "released over infected verdict",
  archived: "archived",
};

/**
 * The badge text for "Certified clean" — deliberately keyed on `ScanVerdict`,
 * not on `isSafe`, so a released-over-infected file still reads as what it
 * is: never certified clean, whatever the buttons currently allow.
 */
export const CERTIFIED_CLEAN_LABEL: Record<ScanVerdict, string> = {
  pending: "no — never inspected",
  clean: "yes",
  infected: "no — infected",
  released_over_infected: "no — released over an infected verdict",
};

/**
 * The console deep link shown to administrators only, in the held-file
 * blocking panel — the escalation path an urgent file's own page carries.
 *
 * Now a real target: `apps/gunaso-admin` exists, and this resolves to its file
 * review screen. It is an **absolute, cross-origin URL** — the console is a
 * separate deployment, so the call site uses an anchor with `target="_blank"`
 * rather than `next/link`. See `@/config/console`.
 */
export function adminConsoleAttachmentUrl(attachmentId: string): string {
  return adminConsoleFileUrl(attachmentId);
}
