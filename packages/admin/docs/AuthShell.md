# AuthShell — Implementation

Consumer docs: [`usage-doc/admin/AuthShell.md`](../../../usage-doc/admin/AuthShell.md).

```
src/shells/AuthShell/
├── AuthShell.tsx        the three bands — emblem header, main, footer — in one
│                        column, or in a 40% column beside a brand panel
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

## Three bands

A column `mih="100dvh"`, split into a header, a `main` with `flex: 1`, and a footer.
The act therefore sits in the middle of whatever is left over, and a viewport too
short to centre it scrolls rather than clipping it — which `justify="center"` on the
page would not have given.

That column is the whole layout when no `aside` is passed, and it is the 40% left
half when one is. Both cases run the same three bands in the same order; only the
alignment and the header lockup change.

## The `aside` split, and the three objections it had to answer

An earlier split-panel version of this shell was deleted, and the note that replaced
it named three costs: it needed **a breakpoint, a hidden landmark, and a repeated
masthead** to survive a narrow screen. Reintroducing the split as an opt-in has to
answer all three, or it is the same mistake with a prop on it.

**The breakpoint.** Conceded — there is one, `visibleFrom="md"` on the panel, and it
is the only breakpoint in the file. The centred layout still has none, because the
prop that adds the breakpoint is the same prop that adds the panel. An app that does
not pass `aside` is not paying for it.

**The hidden landmark.** Answered structurally. The panel is a `Box`, not
`component="aside"` — it is not a landmark, so nothing announced disappears at `md`.
That is not a shortcut: the panel carries brand atmosphere, and a screen-reader user
who never reaches it has missed nothing. Making it a landmark would announce a region
whose entire content is decorative, then remove that announcement on a phone. The
`header` / `main` / `footer` landmarks all live in the form column, which renders at
every width.

**The repeated masthead.** This is the one the old version got wrong. The mark, the
masthead, the heading, and the footer band are all in the **form column**, which is
never hidden — so there is nothing to repeat, and no second copy to drift. The panel
holds only what a phone is allowed to never see. The prop docs state that as a hard
rule: nothing load-bearing goes in `aside`.

## The split starts at the top, and publishes where

The centred layout puts the act in the middle of what is left after the header
and footer. The split puts it at the **top** instead, and that is not a taste
call: there is a second column beside it whose first line has to agree with this
one, and two headings a hundred pixels apart across a hard vertical seam read as
a mistake rather than a composition.

Agreeing on that line takes one number, and the panel cannot ask the DOM how tall
the band above the form column turned out to be. So in the split the band is
_given_ a height — `HEADER_BAND` — rather than taking one, and that height is
published on the aside's wrapper as the custom property
`--auth-shell-header-height`. A panel that wants its first line level with the
heading opposite reads it:

```css
padding-top: calc(
  var(--auth-shell-header-height, 0px) + var(--mantine-spacing-xl)
);
```

The `xl` is the padding `main` adds under the band. Sum the two and both columns
start on the same line, by construction rather than by a number copied into two
files.

A CSS variable rather than an exported constant, deliberately: this is a layout
fact about the box the panel was put in, and reading it as CSS keeps the panel
free of any import from this package. The `0px` fallback makes ignoring it the
safe default, so a panel that does not care is unaffected.

Only the split band is pinned. The centred layout has no second column to agree
with, and gunaso's masthead stacks under a 48px crest that would not fit in 92px
— so it keeps its intrinsic height. An app whose split `brand.mark` is taller
than 28px needs `HEADER_BAND` raised.

The remaining asymmetry is deliberate. The two columns are not peers — 60/40 rather
than half and half, because the form is what the page is _for_ and the panel is the
room it stands in. One constant, `ASIDE_WIDTH`, sets the panel; the form column is
given no width at all and takes the flex remainder, so it is 40% beside the panel and
100% without it. There is no second number to fall out of step.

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

In the split layout the two sit side by side rather than stacked, and the masthead
drops its `ta="center"`. A stacked, centred lockup above a left-aligned form is the
only centred object on the panel, and it reads as an alignment bug rather than a
choice. Everything in the split column shares one flush left edge.

## One left edge, in the split

The lockup, the content `Container` and the footer band all start at the same
gutter — `xl`. That takes two overrides that apply only when `aside` is passed:
`mx={0}` on the container, and `px="xl"` on the footer in place of its `lg`.

The container one is the load-bearing one. `Container` centres itself in its
parent, which is correct in a full-width column and wrong beside a seam: it would
indent the form away from the lockup by half the column's slack, 18px at 1440 and
114px at 1920, so the two would visibly fail to line up and the gap would change
with the window. Pinned to 0, the container's own `px` _becomes_ the column's
single left gutter.

Centred, neither override applies: the footer row is centred so its gutter is not
load-bearing, and the container's auto margins are the whole point of that layout.

## The footer's tag follows its content

`footer` is a `ReactNode`, and the wrapper around it is a `<p>` for a string and
a `<div>` for anything else. That is a rule about what the content _is_, not a
heuristic: a string is a paragraph, and a node arrives with its own elements and
only wants a neutral box to be styled inside.

It matters because `Text` renders a `<p>` by default, and a `<p>` cannot legally
contain the block elements — or the second `<p>` — that a multi-line footer is
made of. The browser closes the paragraph early and the rest of the footer
escapes this wrapper's typography. Hard-coding `div` instead would fix that
caller by quietly demoting every single-line footer out of paragraph semantics
to serve one it does not have.

## `headerAction` is positioned twice, differently

Split: a flex child at the far end of the header band's `Group`. The `Group` uses
`justify="space-between"`, which with a single child behaves exactly like
`flex-start` — so the lockup does not shift when no action is passed.

Centred: taken out of the flow entirely, `position: absolute` in the band's top
corner. It cannot go in the flow there, because the masthead is centred on the
page's axis and a sibling to its right would push it off by half that sibling's
width. Correcting for that needs a spacer the same width as whatever the app
passed, which is not a thing this shell can measure.

## Output contract

The shell renders no data and owns no record, so loading / empty / no-results /
request-failed / permission-denied / read-only / archived / conflicting-edits all
belong to the screen inside it. It has no states of its own.
