# Peppermint Module Build Guide — Update Guide

The skill is a **router + per-path reference set**:

```
mint-module-builder/
├── SKILL.md                          # ROUTER — decision logic, routing table, import map, checklist
└── reference/
    ├── contained-single-page.md      # ContainedModule (one route, modal CRUD)
    ├── contained-multi-page.md       # MultiPageModule (list + new / edit / view routes)
    ├── not-contained.md              # reporting / info-card pages
    └── custom-modules.md             # ModalModule + RouteModule
```

Edit the **narrowest** file for what changed. `SKILL.md` only for things every path shares.

## When to update — what changes where

| Trigger                                              | File(s)                                                                          |
| ---------------------------------------------------- | -------------------------------------------------------------------------------- |
| A shell or primitive is added to `@peppermint/admin` | `SKILL.md` §2 table + §3 import map                                              |
| A shell's props change                               | Nothing here — the references point at `usage-doc/admin/<Shell>.md`; update that |
| A `@peppermint/ui` subpath is added or renamed       | `SKILL.md` §3                                                                    |
| The app file convention changes (names, layout)      | the "File structure" block in the affected `reference/*.md` + `CLAUDE.md` Naming |
| The Contained / Not-Contained / Custom rule changes  | `SKILL.md` §1 (+ the affected reference)                                         |
| ModalModule / RouteModule definition changes         | `reference/custom-modules.md` (keep aligned with `LIFECYCLE.md`)                 |
| A new path-specific mistake is found                 | the matching `reference/*.md` "Common mistakes"                                  |
| The requirements doc format changes                  | `SKILL.md` §4 + `mint-requirements-tuner/SKILL.md`                               |

## Re-study before updating

1. **Package exports** — `packages/admin/src/index.ts` (and its group barrels),
   `packages/ui/src/index.ts`, `packages/ui/package.json → exports`. Nothing is
   documented that is not exported.
2. **Usage docs** — `usage-doc/admin/{DataTableShell,ModalTableShell,FormWrapper,FormShell,
primitives,columns,actions,ModuleErrorBoundary}.md`. The references defer to these.
3. **The reference modules** the guides name — `apps/mojito-app/modules/core/{watches,
brief,auth}/`, `apps/gunaso/modules/core/{registry,dashboard,auth}/`. If they diverge
   from a reference file, the apps win for conventions and the usage-docs win for props.
4. `.claude/CLAUDE.md` and `.claude/LIFECYCLE.md` — root of all conventions and the
   authority for module types.

## Sync checklist

- [ ] Every identifier in `SKILL.md` §3 is exported from the package it is imported from
      (`bash .claude/scripts/config-check.sh` checks this).
- [ ] Every `reference/*.md` names a reference module that exists, and its "File
      structure" matches that module on disk.
- [ ] No reference restates a shell prop table — it links to `usage-doc/admin/`.
- [ ] `reference/custom-modules.md` matches `LIFECYCLE.md → Module Types`.
- [ ] Commit: `[.claude/mint-module-builder] docs: <what changed>`.
