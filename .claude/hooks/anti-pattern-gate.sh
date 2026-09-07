#!/bin/bash
# PreToolUse gate for Edit|Write — hard-blocks known anti-patterns in the INCOMING content.
# Interface: hook JSON on stdin; exit 2 + stderr = deny the tool call with the reason.
# False block? Log it as hook_false_positive in .claude/FAILURE-LOG.md and tighten the
# matcher here (see .claude/GOVERNANCE.md) — never bypass inline.

set -u

INPUT=$(cat)

FILE=$(printf '%s' "$INPUT" | jq -r '.tool_input.file_path // empty')
[ -z "$FILE" ] && exit 0

# Scope: TypeScript sources inside THIS repo's apps/ or packages/ only. Paths are made
# project-relative first, so a relative tool path is checked and a path outside the project is not.
ROOT=${CLAUDE_PROJECT_DIR:-$PWD}
case "$FILE" in
  "$ROOT"/*) REL=${FILE#"$ROOT"/} ;;
  /*) exit 0 ;;   # absolute path outside the project
  *) REL=$FILE ;; # already relative
esac
printf '%s' "$REL" | grep -qE '^(apps|packages)/.*\.(ts|tsx)$' || exit 0

# Incoming content: Write → .content, Edit → .new_string (or .edits[].new_string).
CONTENT=$(printf '%s' "$INPUT" | jq -r '
  [ .tool_input.content // empty,
    .tool_input.new_string // empty,
    ((.tool_input.edits // [])[] | (.new_string // .new_str // empty))
  ] | map(select(. != "")) | join("\n")')
[ -z "$CONTENT" ] && exit 0

REASONS=""

# 1 — Direct @mantine/* import. packages/ui IS the wrapper, so it is exempt.
if ! printf '%s' "$REL" | grep -q '^packages/ui/'; then
  MANTINE_PAT="(from[[:space:]]+[\"']|require\([\"']|import\([\"'])@mantine/"
  HIT=$(printf '%s\n' "$CONTENT" | grep -nE "$MANTINE_PAT" | head -3)
  if [ -n "$HIT" ]; then
    REASONS="$REASONS
[B] Direct @mantine/* import — import from @peppermint/ui instead (add the re-export to the wrapper first if it is missing):
$HIT"
  fi
fi

# 2 — Data fetch inside useEffect. Server state goes through React Query.
# Word boundary before fetch( so refetch()/prefetch() never match; queryFn/mutationFn
# lines are exempt; the window closes at the effect's dependency-array line so an
# adjacent useQuery below an unrelated effect is not flagged.
# Known limitation: only the incoming snippet is scanned, so an Edit that inserts
# a fetch call into an EXISTING useEffect body slips past this gate — the
# post-write scan in design-context.sh and /verify W2 catch that case.
HIT=$(printf '%s\n' "$CONTENT" | awk '
  /useEffect[[:space:]]*\(/ { w = NR + 12 }
  NR <= w && !/queryFn|mutationFn/ && /((^|[^[:alnum:]_])fetch[[:space:]]*\(|axios\.|[^[:alnum:]_]api\.(get|post|put|patch|delete)[[:space:]]*\()/ { printf "%d: %s\n", NR, $0 }
  NR <= w && /\},[[:space:]]*\[/ { w = 0 }' | head -3)
if [ -n "$HIT" ]; then
  REASONS="$REASONS
[B] Data fetch inside useEffect — use useQuery/useMutation (React Query), never useEffect fetching:
$HIT"
fi

# 3 — Inline Axios call. Only the app-root api instance (apps/<app>/[src/]lib/api.ts)
# and @peppermint/api-client may touch axios — a module-local lib/api.ts does NOT qualify.
# `new Axios` is anchored with `\(` so it matches the client constructor only. Without the
# anchor it also matched `new AxiosError(...)` and `new AxiosHeaders()`, which construct plain
# error/header objects and issue no request — the shape a fixtures file needs to reproduce a
# 429 or a dropped connection behind the API seam.
if ! printf '%s' "$REL" | grep -qE '^(packages/api-client/|apps/[^/]+/(src/)?lib/api\.ts$)'; then
  HIT=$(printf '%s\n' "$CONTENT" | grep -nE 'axios\.(get|post|put|patch|delete|create|request)[[:space:]]*\(|new Axios[[:space:]]*\(' | head -3)
  if [ -n "$HIT" ]; then
    REASONS="$REASONS
[B] Inline Axios call — mutations use useMutation with functions that import the app's src/lib/api.ts instance:
$HIT"
  fi
fi

# 4 — "use client" in an app/ page or layout file (those are re-export-only files).
if printf '%s' "$REL" | grep -qE '^apps/[^/]+/app/(.*/)?(page|layout)\.tsx$'; then
  HIT=$(printf '%s\n' "$CONTENT" | grep -nE '^[[:space:]]*["'"'"']use client["'"'"']' | head -1)
  if [ -n "$HIT" ]; then
    REASONS="$REASONS
[B] \"use client\" in an app/ page or layout file — app/ files are re-export-only; move interactivity into the module/layout it imports:
$HIT"
  fi
fi

# 5 — extends Record<string, unknown> on a domain row type. Shells constrain T extends object,
# which a plain interface already satisfies; the index signature only lets typo'd keys through.
# Only React-Flow node data legitimately needs it — a rare case handled via the escape hatch.
# Exemption: FormWrapper<T> (packages/admin) constrains T extends FormValues = Record<string,
# unknown> — a genuinely stricter contract than a shell's `T extends object`, so a plain
# interface does NOT structurally satisfy it (confirmed by tsc: "Index signature for type
# 'string' is missing"). The established codebase convention for a FormWrapper values type is
# `interface FooValues extends Record<string, unknown>` (e.g. mojito-app's WatchFormValues) — so
# an interface whose name ends in "Values" is exempt from this check.
# Comment-only mentions (explaining/citing the rule, e.g. "why this type deliberately
# avoids extends Record<string, unknown>") are not code and must not trip this gate —
# excluded by skipping lines whose trimmed content starts with a comment marker
# (`*` for JSDoc continuation lines, `//` for line comments, `/*`/`/**` for a
# block-comment opener). A real offending declaration never starts a line that way.
HIT=$(printf '%s\n' "$CONTENT" | grep -nE 'extends[[:space:]]+Record<[[:space:]]*string[[:space:]]*,[[:space:]]*unknown[[:space:]]*>' | grep -vE 'interface[[:space:]]+[A-Za-z0-9_]*Values[[:space:]]+extends' | awk -F: '{ rest=$0; sub(/^[0-9]+:/, "", rest); trimmed=rest; sub(/^[[:space:]]*/, "", trimmed); if (trimmed !~ /^(\*|\/\/|\/\*)/) print }' | head -3)
if [ -n "$HIT" ]; then
  REASONS="$REASONS
[B] extends Record<string, unknown> on a domain type — shells constrain T extends object (a plain interface satisfies it). Remove the index signature; only React-Flow node data is exempt (if that is this case, use the escape hatch below):
$HIT"
fi

# 6 — Logic in an app/ page or layout file. Those are re-export-only; a React hook or an inline
# handler means logic leaked out of the module/layout it belongs in. ("use client" is caught by #4.)
if printf '%s' "$REL" | grep -qE '^apps/[^/]+/app/(.*/)?(page|layout)\.tsx$'; then
  HIT=$(printf '%s\n' "$CONTENT" | grep -nE '(^|[^[:alnum:]_])(useState|useEffect|useRef|useMemo|useCallback|useQuery|useMutation)[[:space:]]*\(|onClick=' | head -3)
  if [ -n "$HIT" ]; then
    REASONS="$REASONS
[B] Logic in an app/ page or layout file — these are re-export-only (export { default } from ... or import X; export default X). Move hooks and handlers into the module/layout it imports:
$HIT"
  fi
fi

# 7 — Direct @phosphor-icons/react import. The curated barrel is @peppermint/ui/icons;
# packages/ui IS the barrel, so it is exempt. Comment-only lines are skipped, as in #5.
# (hook_false_negative, FAILURE-LOG 2026-09-07)
if ! printf '%s' "$REL" | grep -q '^packages/ui/'; then
  HIT=$(printf '%s\n' "$CONTENT" | grep -nE "(from[[:space:]]+[\"']|require\([\"']|import\([\"'])@phosphor-icons/react" | awk -F: '{ rest=$0; sub(/^[0-9]+:/, "", rest); trimmed=rest; sub(/^[[:space:]]*/, "", trimmed); if (trimmed !~ /^(\*|\/\/|\/\*)/) print }' | head -3)
  if [ -n "$HIT" ]; then
    REASONS="$REASONS
[B] Direct @phosphor-icons/react import — import the icon from @peppermint/ui/icons (add it to the curated barrel first if it is missing):
$HIT"
  fi
fi

# 8 — The deprecated `sx` prop. Styling order is Mantine props → `style` → a CSS Module
# (CLAUDE.md → Styling). Matches a JSX attribute only: whitespace, `sx=`, then `{` or a quote.
# Comment-only lines are skipped, as in #5.
if printf '%s' "$REL" | grep -qE '\.tsx$'; then
  HIT=$(printf '%s\n' "$CONTENT" | grep -nE "[[:space:]]sx=[{\"']" | awk -F: '{ rest=$0; sub(/^[0-9]+:/, "", rest); trimmed=rest; sub(/^[[:space:]]*/, "", trimmed); if (trimmed !~ /^(\*|\/\/|\/\*)/) print }' | head -3)
  if [ -n "$HIT" ]; then
    REASONS="$REASONS
[B] \`sx\` prop — deprecated. Use Mantine props, then the \`style\` prop, then a CSS Module:
$HIT"
  fi
fi

if [ -n "$REASONS" ]; then
  {
    echo "Anti-pattern gate blocked this write (.claude/hooks/anti-pattern-gate.sh):"
    echo "$REASONS"
    echo ""
    echo "Fix the content and retry. Line numbers refer to the incoming snippet, not the file."
    echo "False positive? Log hook_false_positive in .claude/FAILURE-LOG.md and tighten this gate per .claude/GOVERNANCE.md — do not work around it."
  } >&2
  exit 2
fi

exit 0
