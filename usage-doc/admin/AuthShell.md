# AuthShell

The chrome every pre-auth screen shares: an emblem at the top, the act centred in the
viewport, the masthead again at the foot.

Use it for sign-in, forced password renewal, and any refusal shown to somebody who
cannot get past the door. Do **not** use `AdminShell` for these — there is no
navigation to offer someone who is not signed in.

```tsx
import Image from "next/image";

import { AuthShell } from "@peppermint/admin";

<AuthShell
  brand={{
    mark: (
      <Image
        alt=""
        aria-hidden
        height={48}
        priority
        src="/img/nepal.png"
        width={57}
      />
    ),
    masthead: "Ministry of Home Affairs · Government of Nepal",
    title: "Gunaso",
  }}
  footer="Signing in on a sixth device silently ends your oldest session."
  heading="Sign in to"
  subheading="Complaint Registry"
>
  <SignInForm />
</AuthShell>;
```

## Props

| Prop             | Type             | Default | Notes                                                    |
| ---------------- | ---------------- | ------- | -------------------------------------------------------- |
| `brand`          | `AuthShellBrand` | —       | Required. Who this door belongs to — see below.          |
| `heading`        | `string`         | —       | Required. First line of the page's only `h1`.            |
| `subheading`     | `ReactNode`      | —       | One line under the heading, centred and dimmed.          |
| `children`       | `ReactNode`      | —       | Required. The form, or whatever the screen is for.       |
| `footer`         | `ReactNode`      | —       | A closing note under the content, subdued and set apart. |
| `contentPadding` | `MantineSpacing` | `"xl"`  | Horizontal padding inside the content container.         |

### `AuthShellBrand`

| Field      | Type        | Notes                                                                           |
| ---------- | ----------- | ------------------------------------------------------------------------------- |
| `mark`     | `ReactNode` | The emblem at the top, already sized by the app. Decorative.                    |
| `masthead` | `string`    | Required. The authority behind the app. Shown under the mark and in the footer. |
| `title`    | `string`    | Required. The product name. Second line of the heading, and the footer.         |

## The heading is one sentence on two lines

`heading` is drawn first, then `brand.title` beneath it in the app's accent colour.
Both are inside a single `h1`.

So write `heading` as the first half of a sentence the product name completes:
`"Sign in to"` → **Sign in to** / _Gunaso_. Do not write `"Sign in"` and expect a
second sentence — the two lines are one heading.

A screen whose heading cannot run into the product name (`"Choose a new password"`)
still gets the accent line. There it reads as a brand lockup rather than a sentence,
which is fine and is the only behaviour available — the line is not optional.

## The brand is the app's job, not the shell's

The portal and the console are one credential apart, and an administrator has both
open at once. Somebody signing into each in the same minute should be able to tell
which door they are at before reading a word — so the shell hard-codes nothing:

- **The mark and the copy** come from `brand`. The portal shows the national emblem
  and "Gunaso"; the console shows scales and "Gunaso Console".
- **The accent follows the app's theme.** The product name is drawn in
  `--mantine-primary-color-filled`, so it is green in the portal and bronze in the
  console with nothing passed in.

Pass `aria-hidden` on the `mark` node, and `alt=""` if it is an `<Image>`. It is
decorative — the masthead beneath it says the same thing in words.

## The measure

The content sits in a `Container` fixed at Mantine's `xs` size — 540px — and
`contentPadding` narrows it from the inside. That padding is doing two jobs: it sets
the measure on a wide screen, and it is the gutter that keeps the fields off the edge
on a screen narrower than the container.

## Responsive behaviour

None to configure, beyond that padding. Nothing is hidden at any breakpoint, so
nothing has to be repeated to survive one.

## What it does not do

- **No states.** The shell reads nothing. Loading, error, and refusal states belong
  to the screen you put inside it.
- **No form engine.** Wrap your fields in `FormWrapper` as usual and pass that as
  `children`.
- **No error boundary.** Wrap the screen in `ModuleErrorBoundary` outside the shell,
  the same as any other module.
