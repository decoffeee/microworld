"use client";

import {
  dateColumn,
  StatusBadge,
  type DataTableShellColumn,
} from "@peppermint/admin";
import { Stack, Text } from "@peppermint/ui";
import {
  CalendarBlankIcon,
  FileIcon,
  FingerprintIcon,
  HardDrivesIcon,
  PulseIcon,
  TimerIcon,
  UserIcon,
} from "@peppermint/ui/icons";

import { Mono } from "@/components";
import { formatGregorianDateTime } from "@/lib/bs";

import {
  BACKUP_DELETED_ACCOUNT,
  BACKUP_FILE_REMOVED,
  BACKUP_STATUS_TONES,
  backupFailureHint,
} from "./backups.constants";
import type { BackupRun } from "./backups.types";
import { formatBytes, formatDuration } from "./backups.utils";
import { ChecksumCell } from "./components/ChecksumCell";

/**
 * The history, newest requested first (the server's fixed order — no column is
 * `sortable`, and none is filterable: the list takes only `page` / `page_size`).
 *
 * Ordered by scan priority: when → what happened → the file that proves it →
 * who asked. `dateColumn`'s `icon` is not an option, so it is spread and the
 * icon added after.
 *
 * **No Bikram Sambat twin.** This is an operational log read against server
 * clocks, so the instant is rendered with `formatGregorianDateTime` — the
 * contract's explicit deviation from the app's usual BS-beside-Gregorian.
 */
export const BACKUP_COLUMNS: DataTableShellColumn<BackupRun>[] = [
  {
    ...dateColumn<BackupRun>({
      accessor: "requested_at",
      title: "Requested",
      width: 170,
      format: (value) =>
        formatGregorianDateTime(typeof value === "string" ? value : undefined),
    }),
    icon: CalendarBlankIcon,
  },
  {
    accessor: "status",
    title: "Status",
    icon: PulseIcon,
    width: 280,
    // The word always renders (never colour alone). A failed run adds the
    // server's fixed sentence and the follow-up for its `error_code`.
    render: (row) => {
      const hint = backupFailureHint(row.error_code);
      return (
        <Stack align="flex-start" gap={2}>
          <StatusBadge tones={BACKUP_STATUS_TONES} value={row.status} />
          {row.status === "failed" && row.error ? (
            <Text fz="xs">{row.error}</Text>
          ) : null}
          {row.status === "failed" && hint ? (
            <Text c="dimmed" fz="xs">
              {hint}
            </Text>
          ) : null}
        </Stack>
      );
    },
  },
  {
    accessor: "file_name",
    title: "File",
    icon: FileIcon,
    render: (row) =>
      row.file_name ? (
        <Stack align="flex-start" gap={2}>
          <Mono>{row.file_name}</Mono>
          {row.file_deleted_at !== null ? (
            <Text c="dimmed" fz="xs">
              {BACKUP_FILE_REMOVED}
            </Text>
          ) : null}
        </Stack>
      ) : (
        <Text fz="xs">—</Text>
      ),
  },
  {
    accessor: "size_bytes",
    title: "Size",
    icon: HardDrivesIcon,
    textAlign: "right",
    render: (row) => <Text fz="xs">{formatBytes(row.size_bytes)}</Text>,
  },
  {
    accessor: "sha256",
    title: "Checksum",
    icon: FingerprintIcon,
    render: (row) => <ChecksumCell sha256={row.sha256} />,
  },
  {
    accessor: "duration_seconds",
    title: "Took",
    icon: TimerIcon,
    textAlign: "right",
    render: (row) => (
      <Text fz="xs">{formatDuration(row.duration_seconds)}</Text>
    ),
  },
  {
    accessor: "requested_by",
    title: "Requested by",
    icon: UserIcon,
    // `null` only when the requesting account was later deleted — named, never blank.
    render: (row) => (
      <Text fz="xs">
        {row.requested_by?.username ?? BACKUP_DELETED_ACCOUNT}
      </Text>
    ),
  },
];
