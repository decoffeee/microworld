# Blog Module AI Map

## Purpose

`/storefront/blog` · `/new` · `/[id]` — the storefront's articles: write, preview,
publish, unpublish, delete. Contract: `docs/api-contracts/content.md` → Blog.

## Module type

`[MULTI_PAGE]`. List on `DataTableShell`; `/new` and `/[id]` are **one** editor
(`FormWrapper` + `FormShell`) — only the baseline post differs.

## Routes

| Route                   | `app/` file                                 | Renders          |
| ----------------------- | ------------------------------------------- | ---------------- |
| `/storefront/blog`      | `app/(admin)/storefront/blog/page.tsx`      | `ModuleBlog`     |
| `/storefront/blog/new`  | `app/(admin)/storefront/blog/new/page.tsx`  | `ModuleBlogNew`  |
| `/storefront/blog/[id]` | `app/(admin)/storefront/blog/[id]/page.tsx` | `ModuleBlogEdit` |

## Files

| File                           | Holds                                                                                                                                                                      |
| ------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `blog.tsx`                     | The list — server mode, client-side tabs (All / Published / Drafts), no sort                                                                                               |
| `blog.columns.tsx`             | `buildBlogColumns` — cover thumb, post, author, state, edited, row menu                                                                                                    |
| `blog.api.ts`                  | Every endpoint; multipart cover PATCH; out-of-range page → empty                                                                                                           |
| `blog.hooks.ts`                | `useBlogPost`, publish / delete / cover mutations (click-triggered only)                                                                                                   |
| `blog.keys.ts`                 | `blogKeys = createQueryKeys("blog")`                                                                                                                                       |
| `blog.schema.ts`               | `blogFormSchema` (limits + `markdownProblem` on the body)                                                                                                                  |
| `blog.constants.ts`            | Limits, tones, copy, `blogErrorCode` / `blogErrorDetails` / `blogFieldMessage`                                                                                             |
| `blog.dialogs.tsx`             | Unpublish, delete, and slug-change confirms                                                                                                                                |
| `blog.utils.ts`                | Form-value mapping, `applyBlogFieldErrors`, `counterText`                                                                                                                  |
| `blog.types.ts`                | `BlogAdmin`, `BlogAdminRow`, `BlogFormValues`, `BlogFormHandle`                                                                                                            |
| `pages/new/blog-new.tsx`       | `ModuleBlogNew`                                                                                                                                                            |
| `pages/edit/blog-edit.tsx`     | `ModuleBlogEdit` — load / not-found / failure / editor                                                                                                                     |
| `components/blog-editor/`      | The shared page; `BlogEditor.hooks.ts` owns `finalSubmitFn` (create, edit, slug confirm, errors)                                                                           |
| `components/blog-form-fields/` | Title (a quiet heading-type line) → Details (address, author, excerpt) → body in `MarkdownEditor` → Search engines (collapsed); hands the form to the editor via `formRef` |
| `components/blog-state-bar/`   | State badge + dates, Publish / Unpublish, Delete                                                                                                                           |
| `components/blog-cover/`       | `MediaSlot` wiring (edit only; `/new` explains)                                                                                                                            |
| `components/blog-edit-states/` | Loading / NotFound / Failure                                                                                                                                               |

## Common edit targets

| Task                      | Files                                                                                                                                                        |
| ------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Add / change a form field | `blog.types.ts`, `blog.schema.ts`, `blog.utils.ts` (`EMPTY_BLOG_FORM`, `toBlogFormValues`, `FORM_FIELDS`), `blog.api.ts` (`toPayload`), `BlogFormFields.tsx` |
| A list column             | `blog.columns.tsx`                                                                                                                                           |
| Save behaviour / errors   | `components/blog-editor/BlogEditor.hooks.ts`                                                                                                                 |
| Confirm wording           | `blog.dialogs.tsx`, `blog.constants.ts`                                                                                                                      |

## Known risks — read before editing

1. **The form is remounted after every save**, from the PATCH response
   (`BlogEditor`, keyed on `baseline.saves`). `FormWrapper` reads `initial` once;
   this is what makes "unsaved changes" mean "differs from the server's
   normalised copy". Do **not** key on `updated_at` — Publish and the cover move
   it too and the remount would discard typing.
2. **`finalSubmitFn` calls `blog.api.ts` directly; no `useAppMutation` for the
   save.** `FormWrapper` already notifies on `{ ok: false }`.
3. **Server field errors reach the form through `formRef`.** `finalSubmitFn`
   runs outside the form's context, so `BlogFormFields` stores the form in a ref
   and `applyBlogFieldErrors` calls `setFieldError`. Slug 409 → slug; every
   `details.<field>` → that field (`VALIDATION_ERROR`, `CONTENT_BLOG_BODY_UNSAFE`).
4. **Publish is a bare `PATCH { is_published }`** — it publishes the _saved_
   post, so the button is disabled while the form is dirty. `published_at` is set
   once and frozen; the list keeps the server order (drafts first), so a
   re-published post does not jump.
5. **A changed slug on a live post confirms before saving** (no redirect exists).
   Liveness is read from the query cache (`blogKeys.detail`), not props.
6. **One file per request.** The cover is its own multipart PATCH on a saved
   post; `null` removes it. Do not add it to `FormWrapper` values.
7. **Tabs filter the current page client-side** (`forceFilter`): the header count
   and pager still describe the unfiltered list. The API has no `is_published`
   filter.
8. **The detail query does not refetch on focus/reconnect** and always refetches
   on mount; the editor mounts only after the fresh post arrives
   (`isFetchedAfterMount`). A background failure would otherwise replace the
   editor and lose unsaved text.
9. **Search is capped at 100 chars** in `blog.tsx` (`?q=` longer is a 400).
10. **The body is a rich text editor over a Markdown field** (`MarkdownEditor`,
    owner request 2026-12-12). The API still stores Markdown and refuses HTML,
    so the editor offers only what Markdown can say (no underline, colour or
    alignment) and writes Markdown back on every change. It normalises on the
    first edit (`_x_` → `*x*`, table padding), which is harmless but shows as a
    larger diff than the edit. The title has no visible label; its accessible
    name is `aria-label`.

## What not to touch

- The remount-after-save mechanism (risk 1) and the `formRef` bridge (risk 3).
- The `FormShell` flex-column `Box` in `BlogEditor` — the footer scrolls away without it.
- Shared `MarkdownEditor`, `MarkdownField`, `SlugField`, `MediaSlot`, `AuthedImage` — they live in `@/components`; extend there, never fork.
