#!/bin/bash
# Stop hook — reminds about the verification gates when TS/TSX files were modified.
# Emits JSON systemMessage (plain stdout on Stop is only visible in transcript mode).
#
# Sized to the change, per CLAUDE.md → Task Sizing Gate. A one-line fix and a 900-line
# module build are not the same event, and reminding identically for both trained the
# reminder to be ignored. Under $SMALL_CHANGE_LINES changed lines the hook names one
# gate; above it, the full tiered list.
#
# Deliberately does NOT name /visual-review: CLAUDE.md states it "runs only when the
# user asks for it by name. Do not run it proactively." A hook that solicits it
# contradicts that rule (logged as rule_contradictory in .claude/FAILURE-LOG.md).

set -u

SMALL_CHANGE_LINES=15

cd "${CLAUDE_PROJECT_DIR:-.}" || exit 0

# diff against HEAD so staged-but-uncommitted work is included too
CHANGED=$(git diff HEAD --name-only 2> /dev/null | grep -E '\.(tsx|ts)$')
[ -z "$CHANGED" ] && exit 0

# Total churn across TS sources (added + deleted). Binary rows report "-" and are skipped.
LINES=$(git diff HEAD --numstat -- '*.ts' '*.tsx' 2> /dev/null \
  | awk '$1 != "-" && $2 != "-" { n += $1 + $2 } END { print n + 0 }')

FILES=$(echo "$CHANGED" | head -8)

if [ "$LINES" -lt "$SMALL_CHANGE_LINES" ]; then
  # Tier 0 territory — one gate, no skill menu.
  GATES="/verify"
elif echo "$CHANGED" | grep -qE '(layouts|modules|components)/.*\.tsx$'; then
  GATES="/verify (includes design scan) · /design-check for a full design audit · /simplify if >10 lines changed · /update-ai-map if structure changed"
else
  GATES="/verify (typecheck+lint) · /simplify if >10 lines changed · /update-ai-map if structure changed"
fi

jq -n --arg msg "[post-response] Modified TS/TSX files ($LINES changed lines):
$FILES

Before closing: $GATES" '{systemMessage: $msg}'

exit 0
