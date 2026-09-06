# mojito-app — Motion System

## Philosophy

**No motion on data.** A number that animates when it changes hides the change
it is meant to show, and in this product a changing denominator _is_ the
finding. Motion exists for three things only: to acknowledge a pointer or a key
(hover, focus, a chip changing state), to reveal disclosure (a thread expanding,
a popover), and to bring an overlay in (the evidence drawer). Everything else
is instant.

Source: Mintwater UX Specification A1.4 and D3; `.claude/STANDARDS.md` motion
standards; `.claude/DESIGN.md` Layer 3 ("motion is feedback, not decoration").

## Durations

| Token                  | Value | Use                                                                   |
| ---------------------- | ----- | --------------------------------------------------------------------- |
| `--bit-motion-instant` | 0     | filter recomputation, value updates, denominator changes, chart marks |
| `--bit-motion-quick`   | 120ms | hover, focus, chip state, expand / collapse                           |
| `--bit-motion-panel`   | 200ms | drawer, popover, modal                                                |

All three live in `config/theme/bit.css`. Nothing exceeds 300ms, so nothing
needs a justification under STANDARDS; everything still respects reduced
motion.

## Easing

One curve: `ease-out`. The same easing across the whole app, never mixed within
a module.

## Reduced motion

`prefers-reduced-motion: reduce` collapses every token to `0ms` in `bit.css`, and
`respectReducedMotion: true` in `theme.mantine.ts` does the same for Mantine's
own transitions (`Drawer`, `Popover`, `Collapse`, `Tooltip`). No component
checks the media query itself — it reads the token.

## What animates, and how

| Element                                       | Motion                                                                                         | Token     |
| --------------------------------------------- | ---------------------------------------------------------------------------------------------- | --------- |
| `Pill` button hover / focus                   | colour and border only                                                                         | `quick`   |
| Thread node expand / collapse                 | Mantine `Collapse`                                                                             | `quick`   |
| Correction popover, tooltip                   | Mantine default transition, opacity-first                                                      | `panel`   |
| Evidence drawer                               | Mantine `Drawer` `transitionProps={{ duration }}`, slides in over main; **main does not move** | `panel`   |
| Skeleton                                      | static. No shimmer — a shimmer on a board of squares reads as data                             | `instant` |
| Any figure, chart, denominator, filter result | none                                                                                           | `instant` |

CSS lives in the component's `.module.css`, reading the token:

```css
.pill {
  transition:
    color var(--bit-motion-quick) ease-out,
    border-color var(--bit-motion-quick) ease-out;
}
```

## Anti-patterns

- Counting a figure up or down.
- Animating a bar, cell or step chart into place.
- A spinner over the whole screen — it hides which parts arrived.
- Reflowing the page under a reader when new data lands; surface _"3 new items
  — refresh"_ instead (UX Spec D8).
- Layout-shifting transitions of any kind.
- A second easing curve.
- Framer Motion or GSAP. Not installed; not needed.
