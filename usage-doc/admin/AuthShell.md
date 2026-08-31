# AuthShell

The chrome every pre-auth screen shares: an emblem at the top, the act in the middle
of the viewport, the masthead again at the foot — as one centred column, or as a 40%
column beside a brand panel when you pass `aside`.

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

| Prop             | Type             | Default | Notes                                                                                                                                                        |
| ---------------- | ---------------- | ------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `brand`          | `AuthShellBrand` | —       | Required. Who this door belongs to — see below.                                                                                                              |
| `heading`        | `string`         | —       | Required. First line of the page's only `h1`.                                                                                                                |
| `headingLead`    | `string`         | —       | An opening line above the heading. Also moves `brand.title` inline — see below.                                                                              |
| `subheading`     | `ReactNode`      | —       | One line under the heading, centred and dimmed.                                                                                                              |
| `children`       | `ReactNode`      | —       | Required. The form, or whatever the screen is for.                                                                                                           |
| `footer`         | `ReactNode`      | —       | A closing note under the content, subdued and set apart. A string renders as a `<p>`; a node is wrapped in a `<div>` so it can carry its own block elements. |
| `headerAction`   | `ReactNode`      | —       | A control at the far end of the header band — a scheme toggle, a language picker.                                                                            |
| `contentPadding` | `MantineSpacing` | `"xl"`  | Horizontal padding inside the content container.                                                                                                             |
| `aside`          | `ReactNode`      | —       | A brand panel beside the form. **Switches the layout** — see below.                                                                                          |

### `AuthShellBrand`

| Field      | Type        | Notes                                                                           |
| ---------- | ----------- | ------------------------------------------------------------------------------- |
| `mark`     | `ReactNode` | The emblem at the top, already sized by the app. Decorative.                    |
| `masthead` | `string`    | Required. The authority behind the app. Shown under the mark and in the footer. |
| `tagline`  | `string`    | Optional. A closing line for the footer band, in place of the masthead.         |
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

## A greeting above it — `headingLead`

Pass `headingLead` and the heading becomes two lines of its own, still inside the
one `h1`:

```tsx
<AuthShell brand={{ ...brand, title: "Mojito" }} headingLead="It's nice to see you again!" heading="Log in to">
```

renders **It's nice to see you again!** / **Log in to _Mojito_**.

Note what moved. Without a lead, `brand.title` takes the second line by itself.
With one, that line break has already been spent, so the name runs **inline**
after `heading` — otherwise the heading would be three lines, and a three-line
heading above a form is a page with no anchor.

So `heading` is written the same way either way: the first half of a sentence the
product name completes. The lead only decides whether that sentence gets its own
line.

## `headerAction` — what a signed-out person may change

```tsx
<AuthShell headerAction={<ColorSchemeToggle />} …>
```

Put display preferences here, not in `children`. A scheme toggle inside the
credential form reads as a step in signing in, and it drifts down the page as the
form grows.

In the split it sits opposite the lockup. In the centred layout it is pinned to
the top corner instead of placed in the flow — in the flow it would need an
equal-width spacer on the left to keep the masthead on the page's centre line,
and the shell cannot know how wide whatever you passed is going to be.

## The masthead at the top, the tagline at the foot

The footer band prints `brand.title` and then, after it, `brand.tagline` if you
gave one and `brand.masthead` if you did not.

That fallback is right when the masthead names an authority worth restating — the
portal's ministry line — and wrong when it is the product name again, where the
band would read "MOJITO · MOJITO". Passing a tagline lets the lockup at the top
say only who this is while the foot of the column carries the claim:

```tsx
brand={{ mark, masthead: "Mojito", tagline: "Intelligent marketing done right", title: "Mojito" }}
```

→ top: **🍃 MOJITO** · foot: **MOJITO · INTELLIGENT MARKETING DONE RIGHT**

A claim is the right thing to leave somebody with and the wrong thing to greet
them with.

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

## The split layout — `aside`

Pass `aside` and the shell becomes two columns: the three bands compress into a 40%
column on the left, **left-aligned**, and your node fills the remaining 60% from the
`md` breakpoint up.

```tsx
<AuthShell
  aside={<SignInPanel />}
  brand={{ mark: <MojitoMark />, masthead: "Mojito", title: "Mojito" }}
  heading="Sign in to"
>
  <SignInForm />
</AuthShell>
```

There is no `variant` prop and no ratio to pass — the presence of `aside` is the
whole API. The alignment travels with it: a centred heading over a 40% column has two
ragged edges and nothing for the eye to return to, so against a hard vertical seam
everything goes flush left. The header lockup follows, laying the mark and the
masthead side by side instead of stacked.

**The split sets all three bands to one measure.** The lockup, the content and
the footer are each wrapped in the same `Container`, so they share a left edge —
and that container keeps its auto margins, so the column's content stays
horizontally centred in its 40% with a gutter on both sides rather than being
pushed against the seam.

**The split starts at the top.** Without `aside` the content is centred in the
viewport; with it, the content starts at the top of the column instead, so its
heading can line up with whatever your panel puts at the top of its own.

To line up with it, read the custom property the shell publishes on your panel's
wrapper — it is the height of the brand band above the form column:

```css
padding-top: calc(
  var(--auth-shell-header-height, 0px) + var(--mantine-spacing-xl)
);
```

The `xl` is the padding under the band. Panels that do not use it are unaffected
— the fallback is `0px`.

**Nothing load-bearing goes in `aside`.** Below `md` it is not rendered at all — no
collapsed version, no repeat elsewhere — and the form column takes the full width. A
phone will never see it. It is a brand surface: a value proposition, an illustration,
an atmosphere. Everything a person actually needs — the mark, the masthead, the
heading, the form, the footer — lives in the column that always renders.

Your node gets the full 60%, a `100dvh` sticky viewport, and no styling. It paints
its own background and owns its own padding; the shell does not frame it. Sticky
means a form tall enough to scroll scrolls past a panel that stays put.

## Responsive behaviour

Nothing to configure. Without `aside` there is no breakpoint at all — a single
centred column at a readable measure is already what a phone wants, and a wide
viewport only changes how much empty space sits either side. With `aside` there is
exactly one: the panel at `md`. Nothing is repeated to survive it, because nothing
that disappears was carrying anything.

## What it does not do

- **No states.** The shell reads nothing. Loading, error, and refusal states belong
  to the screen you put inside it.
- **No form engine.** Wrap your fields in `FormWrapper` as usual and pass that as
  `children`.
- **No error boundary.** Wrap the screen in `ModuleErrorBoundary` outside the shell,
  the same as any other module.
