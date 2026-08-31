# AccessMenu — Implementation

Consumer docs: [`usage-doc/ui/AccessMenu.md`](../../../usage-doc/ui/AccessMenu.md).

```
src/components/AccessMenu/
├── AccessMenu.tsx        badge target, level list, grant list, copy-link item
├── AccessMenu.types.ts   public contract — levels, grants, change payload
└── index.ts
```

## Provisional, and what that means precisely

This component shows the current access **level**, changes it, and lists the accounts and
roles that already hold a grant. It does **not** grant, revoke, or invite, and it has no
audit trail.

That is a deliberate stopping point rather than an unfinished one. The real access surface
— account and role pickers, per-grant levels, a record of who changed what — is its own
feature with its own decisions to make. What this component commits to now is the **prop
shape**, so `DataTableShell` can carry `moduleAccess` and `onModuleAccessChange` today and
keep carrying them when the surface behind them is built out.

The practical consequence for a consumer: treat `AccessMenuChange` as reliable and the
`accounts`/`roles` arrays as display-only.

## Words carry the level; the icon and colour do not

Each level is a `{ label, hint, icon }` triple, and the target badge renders the label as
text. `.claude/DESIGN.md` Layer 4 asks that status be words plus colour plus position and
never colour alone — an access level is exactly the kind of fact where a colour-only
treatment strands a colourblind operator with no way to tell "Private" from "Public".

The badge is `color="gray"` at every level for a related reason. Tinting it by openness
(red for public, green for private, or the reverse) would make the badge read as an alarm,
and this is a fact rather than a warning. The four levels also carry a **hint** line —
"Only you", "Anyone with the link" — because the label alone is ambiguous across products;
"Restricted" means nothing until it says what it restricts to.

`LEVEL_ORDER` renders the options most-closed to most-open. The ordering is a claim: it
lets the operator see the scale they are moving along rather than four unrelated options.

## The badge is a target, not a status pill

The trigger is a `Badge` inside an `UnstyledButton` with a tooltip. This deliberately sits
close to the line `DESIGN.md` 1.9 draws between state and action, so it is worth naming
why it is on the right side of it: the badge reports the _current_ level (a fact), and the
button around it opens a menu (navigation), not a lever that changes the world on click.
Nothing is mutated until the operator picks a level inside the dropdown.

The `aria-label` states the level (`Access: Private`) so the control announces the fact it
carries, not just its role.

## Read-only is the absence of `onChange`

```tsx
const readOnly = !onChange;
```

With no handler, every level except the current one renders `disabled`, and the current
one stays legible. The menu becomes a way to _read_ who can reach the module.

This is the shape the permission case wants. `DESIGN.md` Layer 5 asks that a disabled
control explain itself; a consumer that knows the operator lacks the permission passes no
`onChange` and the options visibly exist but cannot be taken — which communicates more
than hiding the menu, because absence reads as "there is no access control here".

The current level is left enabled rather than disabled so it does not grey out the one
piece of information the menu exists to show.

## Copy-link confirms in place

`shareUrl` adds a copy item that writes to the clipboard and swaps its own label to "Link
copied" for two seconds, with `closeMenuOnClick={false}` so the confirmation is visible
where the action happened. A notification would be the alternative and is worse here: the
feedback would appear in a corner of the screen while the operator's eyes are on the menu
(DESIGN.md 1.7 — feedback belongs at the point of action).

The timeout is not cleared on unmount. The `setState` it fires on a dead component is a
no-op in React 19, and the alternative — a ref and a cleanup effect — is more machinery
than a two-second cosmetic reset earns.

`navigator.clipboard.writeText` rejects on an insecure origin or a denied permission, and
that rejection is currently unhandled. See Known limits.

## Grants are listed, not managed

The grant section renders only when there is at least one account or role, and each entry
is a `Menu.Item` with `component="div"` — an item that is a fact, not a target. The count
in the section label ("3 additional grants") is there so the operator can tell at a glance
whether the level is the whole story.

## Known limits

- **No grant management.** Adding, removing, or changing an individual grant is not
  possible here. `accounts` and `roles` are display-only.
- **Clipboard failures are silent.** A rejected `writeText` — insecure origin, denied
  permission — leaves the label reading "Copy link" with nothing copied and no error
  surfaced. `DESIGN.md` Part 6 asks for a request-failed state; this one does not have it.
- **`AccessMenuChange` carries only `level`.** It is an object rather than a bare
  `AccessLevel` so grant deltas can be added to it without breaking callers.
- **No pending state.** The menu reports the `data` it is handed. A consumer whose
  `onChange` is asynchronous sees no in-flight feedback and must render its own.
- **`avatarUrl` on `AccessAccount` is unused.** It is in the type for the eventual grant
  list; nothing renders it today.
