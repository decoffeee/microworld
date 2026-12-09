import {
  dateColumn,
  StatusBadge,
  type DataTableShellColumn,
} from "@peppermint/admin";
import { Text } from "@peppermint/ui";
import {
  ArrowsDownUpIcon,
  CalendarBlankIcon,
  PulseIcon,
  QuestionIcon,
  TagIcon,
} from "@peppermint/ui/icons";

import { formatGregorianDateTime } from "@/lib/bs";

import { FaqOrderCell } from "./components/faq-order-cell";
import { FaqRowActions } from "./components/faq-row-actions";
import { FAQ_STATE_TONES } from "./faq.constants";
import type { FaqAdmin } from "./faq.types";

/**
 * The FAQ list, in scan order: where it sits → what it asks → which group → is
 * it live → when it last moved → the levers.
 *
 * No column sorts: the list's order **is** the storefront's order, and the ↑/↓
 * in the first column edits it. (Sorting would also switch the buttons off.)
 */
export const FAQ_COLUMNS: DataTableShellColumn<FaqAdmin>[] = [
  {
    accessor: "position",
    title: "Order",
    icon: ArrowsDownUpIcon,
    width: 96,
    render: (row) => <FaqOrderCell row={row} />,
  },
  {
    accessor: "question",
    title: "Question",
    icon: QuestionIcon,
    // A long question wraps to two lines and stops — the full text is one click
    // away in the edit modal.
    render: (row) => (
      <Text lineClamp={2} size="sm">
        {row.question}
      </Text>
    ),
  },
  {
    accessor: "topic",
    title: "Topic",
    icon: TagIcon,
    render: (row) => (row.topic === "" ? "—" : row.topic),
  },
  {
    accessor: "is_published",
    title: "State",
    icon: PulseIcon,
    render: (row) => (
      <StatusBadge
        tones={FAQ_STATE_TONES}
        value={row.is_published ? "published" : "draft"}
      />
    ),
  },
  {
    // The row carries no `_bs` twin, so the value is formatted on the store's
    // own clock (Nepal time) rather than the viewer's.
    ...dateColumn<FaqAdmin>({
      accessor: "updated_at",
      title: "Updated",
      format: (value) => formatGregorianDateTime(String(value)),
    }),
    icon: CalendarBlankIcon,
  },
  {
    accessor: "__actions",
    key: "__actions",
    title: "",
    width: 56,
    textAlign: "right",
    render: (row) => <FaqRowActions row={row} />,
  },
];
