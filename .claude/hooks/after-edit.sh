#!/bin/sh
# After Claude edits a src/ TypeScript file: format it (same as lint-staged), then lint it.
# Exit 2 sends the lint output back to Claude so it fixes the problem right away.
file=$(jq -r '.tool_input.file_path // empty')
case "$file" in
  "$CLAUDE_PROJECT_DIR"/src/*.ts | "$CLAUDE_PROJECT_DIR"/src/*.tsx) ;;
  *) exit 0 ;;
esac
[ -f "$file" ] || exit 0
cd "$CLAUDE_PROJECT_DIR" || exit 0
npx prettier --write --log-level warn "$file" >&2
if ! out=$(npx oxlint --deny-warnings "$file" 2>&1); then
  echo "oxlint found problems in $file:" >&2
  echo "$out" >&2
  exit 2
fi
