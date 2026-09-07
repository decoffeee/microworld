#!/bin/bash
# config-check — verifies .claude against the repo it governs. Exit 1 with a list on
# any finding. Run from the repo root; wired into /pre-pr Step 2 and /config-check.
#
# Checks: (a) repo paths named in .claude/**/*.md exist; (b) identifiers the docs
# mandate are exported from packages/admin or packages/ui; (c) no app name that is
# not under apps/; (d) every `/command` named in backticks has a command or skill file;
# (e) every hook in settings.json exists. Placeholders (<app>, *, {a,b}, $VAR) are skipped.
set -u
cd "${CLAUDE_PROJECT_DIR:-$(git rev-parse --show-toplevel 2>/dev/null || pwd)}" || exit 1
python3 - "$@" <<'PY'
import json, os, re, sys, glob, subprocess
root = os.getcwd()
findings = []
def note(kind, where, what): findings.append(f"[{kind}] {where}: {what}")

SKIP = ("ui-ux-pro-max/data/", "ui-ux-pro-max/references/", "FAILURE-LOG", "STANDARDS-PARKED", "ui-ux-pro-max/scripts/")
mds = [p for p in glob.glob(".claude/**/*.md", recursive=True) if not any(s in p for s in SKIP)]
apps = sorted(d for d in os.listdir("apps") if os.path.isdir(os.path.join("apps", d))) if os.path.isdir("apps") else []
placeholder = re.compile(r"[<>*{}$…]")

# (a) paths
# bare `docs/...` is an app-relative convention (apps/<app>/docs/…), so it is not root-checked
path_re = re.compile(r"`((?:apps|packages|usage-doc|\.claude)/[A-Za-z0-9_./()\[\]<>{},*$-]+?)(?::\d+)?`")
for md in mds:
    text = open(md, encoding="utf-8").read()
    for m in path_re.finditer(text):
        raw = m.group(1)
        if placeholder.search(raw): continue
        p = raw.rstrip("/")
        if not os.path.exists(p):
            note("path", md, f"`{raw}` does not exist")

# (b) exports — identifiers in the import map + the Framework Primitives section
def exported(ident):
    pat = rf"export (?:function|const|class|type|interface|enum) {re.escape(ident)}\b|export \{{[^}}]*\b{re.escape(ident)}\b[^}}]*\}}"
    for base in ("packages/admin/src", "packages/ui/src"):
        for dp, _, fs in os.walk(base):
            for f in fs:
                if f.endswith((".ts", ".tsx")):
                    if re.search(pat, open(os.path.join(dp, f), encoding="utf-8", errors="ignore").read()): return True
    return False
idents = set()
skill = ".claude/skills/mint-module-builder/SKILL.md"
if os.path.exists(skill):
    t = open(skill, encoding="utf-8").read()
    for block in re.finditer(r'import (?:type )?\{([^}]*)\} from "@peppermint/admin"', t):
        idents |= {x.strip() for x in block.group(1).replace("\n", " ").split(",") if x.strip()}
claude = ".claude/CLAUDE.md"
if os.path.exists(claude):
    t = open(claude, encoding="utf-8").read()
    sec = t[t.find("## Framework Primitives"):t.find("**Shell type contract**")]
    prose = {"ordering", "total", "resetKeys"}
    for m in re.finditer(r"`([A-Za-z][A-Za-z0-9]{4,})`", sec):
        if m.group(1) not in prose: idents.add(m.group(1))
for ident in sorted(idents):
    if not exported(ident): note("export", "CLAUDE.md / mint-module-builder §3", f"`{ident}` is not exported by packages/admin or packages/ui")

# (c) app names
app_re = re.compile(r"(?<![|(])apps/([a-z0-9-]+)")
stale = re.compile(r"\b(mintway|mintflow-admin|mintflow|grandway|grha)\b")
for md in mds + glob.glob(".claude/hooks/*.sh"):
    text = open(md, encoding="utf-8").read()
    for m in app_re.finditer(text):
        name = m.group(1)
        if name not in apps: note("app", md, f"`apps/{name}` is not an app (have: {', '.join(apps)})")
    for m in stale.finditer(text): note("app", md, f"stale app name `{m.group(0)}`")

# (d) slash commands
cmds = {os.path.basename(p)[:-3] for p in glob.glob(".claude/commands/*.md")}
skills = {os.path.basename(os.path.dirname(p)) for p in glob.glob(".claude/skills/*/SKILL.md")}
routes = {os.path.basename(d.rstrip("/")) for a in apps for d in glob.glob(f"apps/{a}/app/**/", recursive=True)}
slash_re = re.compile(r"`/([a-z][a-z0-9-]*)(?:[ `])")
for md in mds:
    text = open(md, encoding="utf-8").read()
    for m in slash_re.finditer(text):
        name = m.group(1)
        if name in cmds or name in skills or name in routes or name in {"api", "admin"}: continue
        note("command", md, f"`/{name}` has no commands/{name}.md or skills/{name}/SKILL.md")

# (e) hooks
try:
    settings = json.load(open(".claude/settings.json"))
    for event, entries in settings.get("hooks", {}).items():
        for entry in entries:
            for h in entry.get("hooks", []):
                m = re.search(r"\.claude/hooks/[A-Za-z0-9_-]+\.sh", h.get("command", ""))
                if m and not os.path.exists(m.group(0)): note("hook", ".claude/settings.json", f"{event}: {m.group(0)} missing")
except Exception as e:
    note("hook", ".claude/settings.json", f"unreadable: {e}")

if findings:
    print("config-check: %d finding(s)" % len(findings))
    for f in findings: print("  " + f)
    sys.exit(1)
print("config-check: OK — %d docs, %d identifiers, %d apps, %d commands, %d skills" % (len(mds), len(idents), len(apps), len(cmds), len(skills)))
PY
