import type { CSSProperties } from "react";

export const TASK_MODAL = {
  contentPadding: 20,
  headerPaddingX: 20,
  headerPaddingY: 8,
  fieldLabelWidth: 88,
  sectionGap: 12,
  fieldGap: 8,
  majorSectionGap: 8,
} as const;

export const descriptionInputStyles = {
  input: {
    fontSize: "var(--mantine-font-size-xs)",
    border: "1px solid var(--mantine-color-gray-2)",
    borderRadius: "var(--mantine-radius-sm)",
    lineHeight: 1.6,
  },
};

export const tableStyles = {
  th: {
    fontSize: "var(--mantine-font-size-xs)",
    fontWeight: 600,
    color: "var(--mantine-color-gray-6)",
    backgroundColor: "var(--mantine-color-gray-0)",
  },
  td: { fontSize: "var(--mantine-font-size-xs)" },
};

export const headerActionStyle: CSSProperties = {
  border: "1px solid var(--mantine-color-gray-2)",
};
