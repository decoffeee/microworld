#!/bin/bash
# PostToolUse for Edit|Write — (1) records the written path in the session write list
# that stop-reminder.sh reads, (2) auto-formats the touched file with the repo's Prettier,
# so verification's format:check can never fail on freshly written code.

set -u

INPUT=$(cat)

FILE=$(printf '%s' "$INPUT" | jq -r '.tool_input.file_path // empty')
{ [ -z "$FILE" ] || [ ! -f "$FILE" ]; } && exit 0

cd "${CLAUDE_PROJECT_DIR:-.}" || exit 0

# 1 — Session write list (gitignored; one dir per session, keyed by session_id).
SID=$(printf '%s' "$INPUT" | jq -r '.session_id // empty')
case "$FILE" in
  "$PWD"/*)
    if [ -n "$SID" ]; then
      mkdir -p ".claude/.session/$SID"
      printf '%s\n' "${FILE#"$PWD"/}" >> ".claude/.session/$SID/writes"
    fi
    ;;
  *) ;; # outside the repo — not part of the change, so not recorded
esac

# 2 — Format.
case "$FILE" in
  *.ts | *.tsx | *.md | *.css) ;;
  *) exit 0 ;;
esac

ERR=$(pnpm exec prettier --write "$FILE" 2>&1 > /dev/null)
if [ $? -ne 0 ]; then
  # Prettier failing to parse usually means a syntax error in what was just
  # written — tell Claude instead of hiding it.
  jq -n --arg ctx "[WARN] prettier could not format $FILE (likely a syntax error in the content just written):
$(printf '%s' "$ERR" | head -5)" '{hookSpecificOutput: {hookEventName: "PostToolUse", additionalContext: $ctx}}'
fi

exit 0
