# TypeScript

## The strict settings, and what each one costs you

`tsconfig.base.json` turns on more than `strict`. The additions and what they
catch:

| Option                          | What it catches                                                      |
| ------------------------------- | -------------------------------------------------------------------- |
| `strict`                        | the usual suite — null checks, implicit `any`, strict function types |
| `noUncheckedIndexedAccess`      | `arr[0]` is `T \| undefined`; array indexing must be checked         |
| `noImplicitOverride`            | a method overriding a base method must say `override`                |
| `noFallthroughCasesInSwitch`    | a `case` that falls through without `break`                          |
| `noUnusedLocals` / `Parameters` | dead bindings, at compile time rather than lint time                 |
| `verbatimModuleSyntax`          | type-only imports must be written `import type`                      |
| `isolatedModules`               | constructs that a single-file transpiler cannot handle               |

`noUncheckedIndexedAccess` is the one that surprises people. It is worth it: it
turns "the array was empty" from a runtime `undefined is not an object` into a
compile error.

`verbatimModuleSyntax` means the compiler erases nothing implicitly — write
`import type { Foo }` for types, and the ESLint rule
`@typescript-eslint/consistent-type-imports` will fix it for you on `--fix`.

## Rules

**No `any`.** Enforced by `@typescript-eslint/no-explicit-any` at error level.
Reach for `unknown` and narrow, or a generic.

**No unexplained suppressions.** `@ts-expect-error` and `@ts-ignore` require a
description; the ESLint rule rejects a bare one. Prefer `@ts-expect-error` — it
fails the build once the underlying problem is fixed, so it cleans itself up.

**Functional components only.** With one deliberate exception: error boundaries
require `componentDidCatch`, which has no hook equivalent. `ModuleErrorBoundary`
is a class for that reason and no other.

**Props live in `.types.ts`.** Named `<ComponentName>Props`. Inline prop types in
the `.tsx` are not acceptable, even for a two-prop component.

## Generics at the shell boundary

Form values and table rows are different shapes and get different type
parameters:

```ts
ModalTableShell<TRow, TCreate = TRow, TEdit = TCreate>;
ModalFormComponentProps<TRecord, TFormValues = TRecord>;
```

Specify them at the call site — `<ModalTableShell<Grant, GrantFormValues>>` — and
`onSubmit` is typed to the form values. This exists specifically so that
`as unknown as` never appears at that boundary. A cast there means the generics
were not supplied.

## Domain types are plain interfaces

The shells constrain `T extends object`. A plain interface satisfies that:

```ts
interface Grant {
  id: number;
  name: string;
} // ✅
interface Grant extends Record<string, unknown> {} // ❌
```

Adding an index signature to satisfy a shell defeats every subsequent typo check
on that type — `grant.nmae` becomes legal. The only legitimate exception is
React-Flow node data, whose own API demands it.

A repo hook blocks this pattern on write. If it fires on something that is
genuinely not a domain type, the fix is to reshape the type — as `ListParams`
did, moving loose keys into an explicit `filters` bag — or to log a
`hook_false_positive` in `.claude/FAILURE-LOG.md` and tighten the gate. Not to
work around it.
