#!/bin/sh
# Before Claude finishes a turn: if src/ changed, typecheck + lint must pass.
# stop_hook_active = Claude is already fixing a previous failure; let it stop so this never loops.
[ "$(jq -r '.stop_hook_active')" = "true" ] && exit 0
cd "$CLAUDE_PROJECT_DIR" || exit 0
[ -z "$(git status --porcelain -- src)" ] && exit 0
if ! out=$( (npm run typecheck --silent && npm run lint --silent) 2>&1); then
  echo "Typecheck or lint failed. Fix these before finishing:" >&2
  echo "$out" | tail -40 >&2
  exit 2
fi
