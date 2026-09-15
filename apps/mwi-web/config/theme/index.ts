import { createTheme } from "@peppermint/ui";
import { configThemeMantineMain } from "./theme.mantine.main";
import { configThemeMantineComponents } from "./theme.mantine.components";

/* `createTheme` already returns MantineThemeOverride — annotating it added nothing
   but an `any` that silently swallowed typos in every token below. */
export const configThemeMantine = createTheme({
  ...configThemeMantineMain,
  components: configThemeMantineComponents,
});
