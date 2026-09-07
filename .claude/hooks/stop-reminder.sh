#!/bin/bash
# Stop hook — one line naming the verification gate for the files THIS SESSION wrote.
# Emits JSON systemMessage (plain stdout on Stop is only visible in transcript mode).
#
# Scope: the write list kept by format-on-write.sh under .claude/.session/<session_id>/,
# not `git diff HEAD` — so the user's own uncommitted work never triggers it. Sized to
# the change per CLAUDE.md → Task Sizing Gate; it names the tiered gate and nothing
# else. It deliberately does NOT solicit /simplify, /design-check, /update-ai-map, or
# /visual-review: which of those run is the gate's decision (Tier 0 forbids them all),
# and a hook that suggests them on every stop trains itself to be ignored
# (rule_contradictory, .claude/FAILURE-LOG.md 2026-09-07).

set -u

INPUT=$(cat)
SID=$(printf '%s' "$INPUT" | jq -r '.session_id // empty')
[ -z "$SID" ] && exit 0

cd "${CLAUDE_PROJECT_DIR:-.}" || exit 0
LIST=".claude/.session/$SID/writes"
[ -f "$LIST" ] || exit 0

CHANGED=$(sort -u "$LIST" | while read -r f; do [ -f "$f" ] && printf '%s\n' "$f"; done | grep -E '\.(ts|tsx)$')
[ -z "$CHANGED" ] && exit 0

# Churn across those files (added + deleted, uncommitted). Binary rows report "-".
LINES=$(printf '%s\n' "$CHANGED" | tr '\n' '\0' | xargs -0 git diff HEAD --numstat -- 2> /dev/null \
  | awk '$1 != "-" && $2 != "-" { n += $1 + $2 } END { print n + 0 }')
COUNT=$(echo "$CHANGED" | wc -l | tr -d ' ')
FILES=$(echo "$CHANGED" | head -6)

if [ "$LINES" -lt 15 ]; then
  GATE="Tier 0 gate: pnpm format && pnpm check-types"
elif [ "$COUNT" -le 5 ]; then
  GATE="Tier 1 gate: pnpm format && pnpm check-types && pnpm lint"
else
  GATE="Tier 2 gate: /verify (then the PARALLEL.md §7 review ask)"
fi

jq -n --arg msg "[post-response] This session wrote $COUNT TS/TSX file(s), $LINES changed lines:
$FILES

Before closing, if not already run — $GATE" '{systemMessage: $msg}'
exit 0
