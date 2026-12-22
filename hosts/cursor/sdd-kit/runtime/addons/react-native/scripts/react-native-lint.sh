#!/bin/bash
#
# PostToolUse hook (Write|Edit matcher) - async ESLint check of one edited file in an Expo repo.
#
# The repo is found by walking up from the edited file to the nearest package.json, so the hook
# works when Claude Code was started in a workspace folder above the repo. It does nothing in a
# repo without expo. Never starts a package runner. Always exits 0 (async hooks cannot block).
#

set -uo pipefail

command -v jq >/dev/null 2>&1 || exit 0
FILE_PATH=$(jq -r '.tool_input.file_path // empty' 2>/dev/null)
[[ -n "$FILE_PATH" && -f "$FILE_PATH" ]] || exit 0

case "$FILE_PATH" in
    */node_modules/*|*.d.ts) exit 0 ;;
    *.ts|*.tsx|*.js|*.jsx) ;;
    *) exit 0 ;;
esac

REPO=$(cd "$(dirname "$FILE_PATH")" 2>/dev/null && pwd -P) || exit 0
FILE_PATH="$REPO/$(basename "$FILE_PATH")"
while [[ "$REPO" != "/" && ! -f "$REPO/package.json" ]]; do REPO=$(dirname "$REPO"); done
[[ -f "$REPO/package.json" ]] || exit 0
jq -e '(.dependencies // {}) | has("expo")' "$REPO/package.json" >/dev/null 2>&1 || exit 0
[[ -x "$REPO/node_modules/.bin/eslint" ]] || exit 0

if ! OUT=$(cd "$REPO" && ./node_modules/.bin/eslint --no-warn-ignored "$FILE_PATH" 2>&1); then
    jq -cn --arg m "Lint: ESLint found problems in ${FILE_PATH#"$REPO"/}: $(printf '%s' "$OUT" | head -c 600)" '{systemMessage: $m}'
fi

exit 0
