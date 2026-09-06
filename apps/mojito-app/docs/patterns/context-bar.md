# Pattern — Context bar

The strip under the shell header that says where you are. It carries three
things, always: which **watch or case** you are inside, the active **time
window**, and **collection health** for that window — plus **data-as-of**.
Collection health is never hidden in a settings page (Mintwater _Frontend
Implementation_ §7.2).

## Rendering

- One shared wrapper under `layouts/`, rendered by every `(admin)` page as the
  sticky first child of the content panel (`AdminShell` exposes no aside or
  secondary header). Height `--bit-bar-height`.
- Subject as a `MaybeLink` in `Mono fz="md"` (a lever); window as a `Pill`
  button; health as a `Pill` span with an icon and a word; data-as-of as an
  `Eyebrow`. A case shows its **frozen-baseline** marker here.
- Multi-workspace installs add the client name and a persistent band so two
  clients can never be confused.

## Rules

- Never scrolls away.
- Health _unknown_ renders as unknown, never as healthy.
- New data arriving mid-session surfaces here as _"3 new items — refresh"_, not
  as a reflow under the reader.
