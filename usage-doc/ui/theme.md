# peppermintTheme

```tsx
import { peppermintTheme } from "@peppermint/ui";
```

The design system every app in this repo renders with — palette, typography,
contrast rules, and component defaults.

**You will rarely import this.** `AppWrapper` applies it automatically, and an
app's own `theme` prop is merged on top of it rather than replacing it. It is
exported for tests, Storybook decorators, and anything that mounts a
`MantineProvider` without `AppWrapper`.

## What it sets

### Colour

`brand` is the primary palette — a deep blue ramp, 10 shades plus an 11th that
Mantine uses for the `filled` variant when `autoContrast` decides shade 6 is too
light for white text.

```tsx
<Button>Save</Button>                       // brand, automatically
<Badge color="brand.3">Draft</Badge>        // a specific shade
<Text c="dimmed">…</Text>                   // unchanged Mantine grey
```

`primaryShade` is `6` in light mode and `5` in dark. `autoContrast` is on with a
`luminanceThreshold` of `0.5`, so text on a coloured surface flips between black
and white based on that surface — you do not pick label colours by hand, and a
brand-filled button is legible in both schemes.

`white` is `#fefefe` and `black` is `#111`; neither is pure, which is what keeps
large light surfaces from glaring.

`dark` is overridden too. Mantine's stock ramp renders the body at `dark-7`
(`#242424`), which reads as charcoal; the theme deepens the surface end so
`dark-7` — the body and default `Paper` background in dark mode — is `#111`,
matching `black`. Shades `0–3` are Mantine's (text on dark surfaces), `4–6`
sit above the body for borders, hovers, and elevated variants, and `8–9` sit
below it for recessed surfaces. Reach for `var(--mantine-color-dark-N)` rather
than a hand-written hex when a dark-mode surface needs a specific value.

### Typography

Stack Sans, with `fontSmoothing` on — `Stack Sans Text` for body and
`Stack Sans Headline` for headings. `h1` is 36px; the rest of the scale is
Mantine's default.

> **The font is not loaded yet.** Stack Sans is not on Google Fonts, and nothing
> in the repo ships the files or a `next/font/local` declaration, so it currently
> falls back to the platform sans-serif. Drop the `.woff2` files into the app and
> load them from its root layout to see the real thing.

### Component defaults

| Component                                                         | Default                                                |
| ----------------------------------------------------------------- | ------------------------------------------------------ |
| `Container`                                                       | `size={1440}`                                          |
| `Text`                                                            | `fw={500}`                                             |
| `Button`                                                          | `size="sm"`, `xs` font                                 |
| `TextInput` `PasswordInput` `NumberInput` `Textarea` `PillsInput` | `size="sm"`; label, control, and error text all `xs`   |
| `DateInput` `MonthPickerInput` `YearPickerInput`                  | same as the text inputs                                |
| `Select` `MultiSelect`                                            | same, plus `xs` option text in the dropdown            |
| `Menu`                                                            | `xs` item text                                         |
| `Modal`                                                           | bold header with a bottom border; **body padding `0`** |

`--mantine-font-size-xs` is the type size across every form control, so labels,
inputs, errors, and dropdown options all line up.

## Modal body padding is `0`

Deliberate: modal content renders edge-to-edge so a table or an image can reach
the frame. **Every modal must restore its own padding**, and how depends on which
API you use:

```tsx
// Modal / modals.open — pad a content wrapper, never the modal's `styles`
<Modal opened={opened} onClose={close} title="Edit user">
  <Stack p="md">
    <UserForm />
  </Stack>
</Modal>;

// useConfirmModal / modals.openConfirmModal — here you do use `styles`
modals.openConfirmModal({
  title: "Delete user",
  styles: { inner: { padding: "var(--mantine-spacing-md)" } },
  children: <Text>This cannot be undone.</Text>,
});
```

Shipping a modal whose content sits flush against the edges is a bug. See the
Modals rule in `CLAUDE.md`.

## Overriding

Per app, through `AppWrapper` — merged on top, so you only state the difference:

```tsx
<AppWrapper theme={{ defaultRadius: "xl" }}>
```

If two apps need the same override, it is not an override — put it in
`peppermintTheme` and let every app inherit it.

## Mounting it directly

Only outside `AppWrapper`:

```tsx
import { MantineProvider, peppermintTheme } from "@peppermint/ui";

<MantineProvider theme={peppermintTheme}>{ui}</MantineProvider>;
```

`peppermintThemeMain` (palette and typography) and `peppermintThemeComponents`
(component defaults) are exported separately for the rare case that needs one
half without the other.

## Server Components

`@peppermint/ui` is a `"use client"` module, so the theme cannot be read from a
Server Component — on the server its exports are client-reference proxies, and
`createTheme`/`Component.extend()` are not available. This is why `AppWrapper`
applies the theme itself, below the client boundary, instead of an app importing
it in a layout and passing it down.

A Server Component that needs the colour scheme should keep a plain constant of
its own (see `apps/gunaso/config/theme/colorScheme.ts`), importing only a type.
