"use client";

import {
  Button,
  Container,
  DateInput,
  Divider,
  MantineSize,
  Menu,
  Modal,
  MonthPickerInput,
  MultiSelect,
  NavLink,
  NumberInput,
  Paper,
  PasswordInput,
  PillsInput,
  Select,
  SimpleGrid,
  Text,
  Textarea,
  TextInput,
  YearPickerInput,
} from "@peppermint/ui";
import type { MantineThemeComponents } from "@peppermint/ui";

type propDefaults = {
  fontSize: string;
  lineHeight: string;
  inputSize: MantineSize;
  containerSize: number | string;
};

const defaults: propDefaults = {
  fontSize: "var(--mantine-font-size-xs)",
  lineHeight: "",
  // * Inputs
  inputSize: "sm",
  // * Container
  containerSize: 1440,
};

const defaultInputStyleProps = {
  input: {
    fontSize: defaults.fontSize,
  },
  label: {
    fontSize: defaults.fontSize,
  },
  error: {
    fontSize: defaults.fontSize,
  },
};

export const configThemeMantineComponents: MantineThemeComponents = {
  Container: Container.extend({
    defaultProps: {
      size: defaults?.containerSize || "",
    },
  }),

  Text: Text.extend({
    defaultProps: {
      fw: 500,
    },
  }),
  Button: Button.extend({
    defaultProps: {
      radius: 0,
      size: defaults.inputSize,
      style: {
        fontSize: defaults.fontSize,
      },
    },
  }),

  TextInput: TextInput.extend({
    defaultProps: {
      size: defaults.inputSize,
      styles: {
        label: {
          fontSize: defaults.fontSize,
        },
        input: {
          fontSize: defaults.fontSize,
        },
      },
    },
  }),

  PillsInput: PillsInput.extend({
    defaultProps: {
      size: defaults.inputSize,
      styles: {
        label: {
          fontSize: defaults.fontSize,
        },
        input: {
          fontSize: defaults.fontSize,
        },
      },
    },
  }),
  PasswordInput: PasswordInput.extend({
    defaultProps: {
      size: defaults.inputSize,
      styles: {
        label: {
          fontSize: defaults.fontSize,
        },
        input: {
          fontSize: defaults.fontSize,
        },
      },
    },
  }),
  NumberInput: NumberInput.extend({
    defaultProps: {
      size: defaults.inputSize,
      styles: {
        label: {
          fontSize: defaults.fontSize,
        },
        input: {
          fontSize: defaults.fontSize,
        },
      },
    },
  }),
  Textarea: Textarea.extend({
    defaultProps: {
      size: defaults.inputSize,
      styles: {
        label: {
          fontSize: defaults.fontSize,
        },
        input: {
          fontSize: defaults.fontSize,
        },
      },
    },
  }),
  Select: Select.extend({
    defaultProps: {
      size: defaults.inputSize,
      styles: {
        ...defaultInputStyleProps,
        label: {
          fontSize: defaults.fontSize,
        },
        option: {
          fontSize: defaults.fontSize,
        },
      },
    },
  }),
  Pills: PillsInput.extend({
    defaultProps: {
      size: defaults.inputSize,
      styles: {
        input: {
          fontSize: defaults.fontSize,
        },
      },
    },
  }),
  MultiSelect: MultiSelect.extend({
    defaultProps: {
      size: defaults.inputSize,
      styles: {
        ...defaultInputStyleProps,
        label: {
          fontSize: defaults.fontSize,
        },
        option: {
          fontSize: defaults.fontSize,
        },
      },
    },
  }),
  DateInput: DateInput.extend({
    defaultProps: {
      size: defaults.inputSize,
      styles: defaultInputStyleProps,
    },
  }),
  MonthPickerInput: MonthPickerInput.extend({
    defaultProps: {
      size: defaults.inputSize,
      styles: defaultInputStyleProps,
    },
  }),
  YearPickerInput: YearPickerInput.extend({
    defaultProps: {
      size: defaults.inputSize,
      styles: defaultInputStyleProps,
    },
  }),

  Menu: Menu.extend({
    defaultProps: {
      styles: {
        item: {
          fontSize: defaults.fontSize,
          //fontWeight: 600,
        },
      },
    },
  }),
  Modal: Modal.extend({
    defaultProps: {
      styles: {
        header: {
          fontSize: "var(--mantine-font-size-sm) !important",
          fontWeight: 900,
          borderBottom:
            "var(--border-width) solid var(--mantine-color-gray-light)",
        },
        body: {
          padding: 0,
        },
      },
    },
  }),
  Paper: Paper.extend({
    defaultProps: {
      radius: 0,
    },
  }),
  SimpleGrid: SimpleGrid.extend({
    defaultProps: {
      spacing: 4,
    },
  }),
};
