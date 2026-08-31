"use client";

import {
  Button,
  Container,
  Menu,
  Modal,
  MultiSelect,
  NumberInput,
  PasswordInput,
  PillsInput,
  Select,
  Text,
  Textarea,
  TextInput,
} from "@mantine/core";
import type { MantineSize, MantineThemeOverride } from "@mantine/core";
import { DateInput, MonthPickerInput, YearPickerInput } from "@mantine/dates";

interface ThemeDefaults {
  fontSize: string;
  inputSize: MantineSize;
  containerSize: number | string;
}

const defaults: ThemeDefaults = {
  fontSize: "var(--mantine-font-size-xs)",
  inputSize: "sm",
  containerSize: 1440,
};

/**
 * Every input renders its label, its control, and its error message at the same
 * size. Applied to all of them rather than repeated per component, so the three
 * cannot drift apart.
 */
const inputStyles = {
  input: { fontSize: defaults.fontSize },
  label: { fontSize: defaults.fontSize },
  error: { fontSize: defaults.fontSize },
};

/** Text inputs and their look-alikes: same size, same typography. */
const inputDefaults = {
  size: defaults.inputSize,
  styles: inputStyles,
};

/** Inputs with a dropdown — the option list matches the control. */
const selectDefaults = {
  size: defaults.inputSize,
  styles: {
    ...inputStyles,
    option: { fontSize: defaults.fontSize },
  },
};

export const peppermintThemeComponents: MantineThemeOverride["components"] = {
  Container: Container.extend({
    defaultProps: { size: defaults.containerSize },
  }),
  Text: Text.extend({
    defaultProps: { fw: 500 },
  }),
  Button: Button.extend({
    defaultProps: {
      size: defaults.inputSize,
      style: { fontSize: defaults.fontSize },
    },
  }),

  TextInput: TextInput.extend({ defaultProps: inputDefaults }),
  PasswordInput: PasswordInput.extend({ defaultProps: inputDefaults }),
  NumberInput: NumberInput.extend({ defaultProps: inputDefaults }),
  Textarea: Textarea.extend({ defaultProps: inputDefaults }),
  PillsInput: PillsInput.extend({ defaultProps: inputDefaults }),
  DateInput: DateInput.extend({ defaultProps: inputDefaults }),
  MonthPickerInput: MonthPickerInput.extend({ defaultProps: inputDefaults }),
  YearPickerInput: YearPickerInput.extend({ defaultProps: inputDefaults }),

  Select: Select.extend({ defaultProps: selectDefaults }),
  MultiSelect: MultiSelect.extend({ defaultProps: selectDefaults }),

  Menu: Menu.extend({
    defaultProps: {
      styles: { item: { fontSize: defaults.fontSize } },
    },
  }),

  // Body padding is 0 by design: modal content renders edge-to-edge, and each
  // modal restores its own padding on a content wrapper (Box / Stack /
  // Modal.Section). See the Modals rule in CLAUDE.md — a confirm modal is the
  // exception and pads through `styles.inner`.
  Modal: Modal.extend({
    defaultProps: {
      styles: {
        header: {
          fontSize: "var(--mantine-font-size-sm)",
          fontWeight: 900,
          borderBottom: "1px solid var(--mantine-color-gray-light)",
        },
        body: { padding: 0 },
      },
    },
  }),
};
