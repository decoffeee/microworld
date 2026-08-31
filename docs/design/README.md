# Design Guidelines — Intake

Landing place for design material: brand docs, token lists, style guides, in
whatever format they arrive. Like [`docs/backend/`](../backend/README.md), this is
an **input** to a sync command rather than prose to maintain by hand.

Empty today — no guidelines have been received.

## Workflow

Drop the material here, then:

```
/sync-design <app>
```

That produces, per app:

```
apps/<app>/docs/design/
├── design-system.md    tokens: color, spacing, type, radius, elevation
├── motion-system.md    durations, easings, reduced-motion behaviour
└── DESIGN.md           doctrine: page patterns, layout rules, states
```

…**and** the matching Mantine theme values in
`apps/<app>/config/theme/`. That second half is the point: tokens written down
but not wired into the theme are advice. Wired into the theme, they are the only
values a component can reach for.

## Why this matters before any UI work

No raw hex colors. No arbitrary spacing. No one-off visual values. Those rules
are only enforceable once the tokens exist — until then every "just this once"
value is defensible, and the design system never converges.

So: `/sync-design` before building visual modules, not after.

## Reading order for UI work

1. [`.claude/DESIGN.md`](../../.claude/DESIGN.md) — admin design doctrine,
   repo-wide
2. `apps/<app>/docs/design/design-system.md` — this app's tokens
3. `apps/<app>/docs/design/motion-system.md` — before any animation

Then `/design-check` before calling the work done, and `/visual-review <route>`
to actually look at what was built.

## Motion

Framer Motion is for intentional animation only. Anything over 300ms, or anything
that shifts layout, must check `useReducedMotion()` and reduce or skip. That is
an accessibility requirement, not a preference — vestibular disorders are the
reason the OS setting exists.
