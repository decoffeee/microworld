# AccessMenu — Usage

Implementation notes: [`packages/ui/docs/AccessMenu.md`](../../packages/ui/docs/AccessMenu.md).

> **Provisional.** This component shows and changes the access **level**, and lists the
> accounts and roles that already hold a grant. It does **not** grant, revoke, or invite,
> and it keeps no audit trail. The prop shape is the part meant to survive the real access
> feature — build against it, but treat `accounts` and `roles` as display-only.

```tsx
import { AccessMenu } from "@peppermint/ui";

<AccessMenu
  data={{ level: "restricted", roles: [{ id: "ops", name: "Operations" }] }}
  shareUrl="https://admin.example.com/users"
  onChange={({ level }) => updateAccess.mutate({ level })}
/>;
```

## Props

| Prop       | Type                                 | Default | Description                                                                           |
| ---------- | ------------------------------------ | ------- | ------------------------------------------------------------------------------------- |
| `data`     | `AccessMenuData`                     | —       | **Required.** The current level plus any accounts and roles holding a grant.          |
| `onChange` | `(change: AccessMenuChange) => void` | —       | Called with the picked level. **Omit to render the menu read-only** — see below.      |
| `shareUrl` | `string`                             | —       | When set, the menu offers a copy-link item that confirms in place with "Link copied". |

### Types

```ts
type AccessLevel = "private" | "restricted" | "organization" | "public";

interface AccessAccount {
  id: string;
  name: string;
  email?: string;
  avatarUrl?: string; // in the type for the eventual grant list; not rendered today
}

interface AccessRole {
  id: string;
  name: string;
}

interface AccessMenuData {
  level: AccessLevel;
  accounts?: AccessAccount[]; // display-only
  roles?: AccessRole[]; // display-only
}

interface AccessMenuChange {
  level: AccessLevel;
}
```

## The four levels

Rendered most-closed to most-open, each with a hint line, because the label alone is
ambiguous across products.

| Level          | Hint                         |
| -------------- | ---------------------------- |
| `private`      | Only you                     |
| `restricted`   | Named people and roles       |
| `organization` | Everyone in the organization |
| `public`       | Anyone with the link         |

The trigger badge is grey at every level and always carries the label as text — an access
level is a fact, and colour alone would strand a colourblind operator.

## Read-only mode

Omit `onChange` and every level except the current one renders disabled. The menu becomes
a way to read who can reach the module.

This is the shape the permission-denied case wants: an operator who lacks the right to
change access still sees that access control exists and what it is set to. Hiding the menu
instead reads as "there is no access control here".

```tsx
<AccessMenu data={moduleAccess} shareUrl={shareUrl} />
```

## Inside DataTableShell

The shell renders this for you — pass `moduleAccess` and, when the operator may change it,
`onModuleAccessChange`. `hideAccessMenu` suppresses it entirely.

```tsx
<DataTableShell
  hideAccessMenu={!canManageAccess}
  moduleAccess={{ level: "organization" }}
  shareUrl={shareUrl}
  onModuleAccessChange={({ level }) => setAccess.mutate({ level })}
  {...rest}
/>
```

## Notes

- **No pending state.** The menu renders the `data` it is handed. An asynchronous
  `onChange` shows no in-flight feedback — render your own, or update optimistically.
- **Clipboard failures are silent.** A rejected `writeText` (insecure origin, denied
  permission) leaves the label unchanged with nothing copied. Do not rely on the copy item
  where the failure matters.
- `AccessMenuChange` is an object rather than a bare `AccessLevel` so grant deltas can be
  added to it later without breaking your handler.
