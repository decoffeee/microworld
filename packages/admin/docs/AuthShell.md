# AuthShell — Implementation

Consumer docs: [`usage-doc/admin/AuthShell.md`](../../../usage-doc/admin/AuthShell.md).

```
src/shells/AuthShell/
├── AuthShell.tsx        the three bands — emblem header, centred main, footer
├── AuthShell.types.ts   public contract — the brand object and the shell props
└── index.ts
```

## One shell, two doors

`apps/gunaso` and `apps/gunaso-admin` each had their own `AuthFrame`, and the two
files were the same layout with a different icon and a different product name. They
have to _look_ different — the portal and the console are one credential apart, and
an administrator holds both open at once (UC-017) — but nothing about the geometry
was ever app-specific.

So the shell owns the layout and nothing else. Everything that distinguishes the two
doors arrives through the `brand` prop: the mark, the authority line, the product
name. The accent is not even a prop — the product name in the heading is drawn in
`--mantine-primary-color-filled`, which is green in the portal and bronze in the
console because each app's theme says so.

## Three bands, no breakpoint

A column `mih="100dvh"`, split into a header, a `main` with `flex: 1`, and a footer.
The act therefore sits in the middle of whatever is left over, and a viewport too
short to centre it scrolls rather than clipping it — which `justify="center"` on the
page would not have given.

There is no responsive behaviour to speak of, and that is the point of this layout
rather than an omission. A single centred column at a readable measure is already
what a phone wants; the only thing a wide viewport changes is how much empty space
sits either side. The earlier split-panel version needed a breakpoint, a hidden
landmark, and a repeated masthead to survive a narrow screen. This one needs none.

## No stylesheet, on purpose

`@peppermint/admin` is built by `tsc`. `tsc` type-checks TypeScript and emits
JavaScript; it does not copy `.css` files into `dist`. A `.module.css` next to this
component would compile in the app's dev server and vanish from the published
package — the worst kind of failure, because it works locally.

No package component in this repo ships CSS, and this one does not break the rule.
Every value is a Mantine prop or an inline `style`, and the one that needs a
scheme-aware answer (the page ground) uses the native CSS `light-dark()` function
rather than two rules.

## The measure lives on a `Container`

The content column is a `Container` at Mantine's `xs` size (540px), narrowed from the
inside by `contentPadding`. The shell therefore has no width constant of its own to
keep in sync with the design system, and the same padding that sets the measure on a
wide screen is the gutter that keeps the fields off the edge on a narrow one.

## One `h1`, two lines

The heading is `heading` on the first line and `brand.title` on the second, drawn in
the app's accent. The product name is a `span` with `display: block` **inside** the
`Title`, not an element of its own:

- Promoting it to a heading puts two `h1`s on the page.
- Demoting it to `h2` claims the sign-in form is a section _of_ the brand, which is
  backwards.

It is one sentence set on two lines — which is why the sign-in screens pass
`"Sign in to"` rather than `"Sign in"`. A screen whose heading does not want to run
into the product name still gets the accent line; on those it reads as a lockup
rather than a sentence, which is the intended fallback.

## The masthead appears twice

Once under the emblem, once in the footer. That is deliberate: the header scrolls
away on a short viewport, and this is a government system where the first question at
a counter terminal is whose it is. The answer should survive scrolling.

The mark itself is decorative — apps pass `aria-hidden` on the node — because the
line beneath it says the same thing in words. Announcing both is one announcement too
many.

## Output contract

The shell renders no data and owns no record, so loading / empty / no-results /
request-failed / permission-denied / read-only / archived / conflicting-edits all
belong to the screen inside it. It has no states of its own.
