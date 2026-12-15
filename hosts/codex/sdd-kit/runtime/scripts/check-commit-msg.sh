#!/bin/bash
#
# PreToolUse hook (Bash matcher) - Conventional Commits validator.
#
# When the tool input is a `git commit -m "..."` (or `--message=...`), verify
# the message follows Conventional Commits: type(scope?): subject
# Allowed types: feat, fix, docs, style, refactor, perf, test, build, ci,
#                chore, revert.
# The scope is a lowercase area (refunds, api/v2) or a Jira-style ticket key
# (PROJ-123, MY_PROJ-7). A key can also trail the subject: fix(x): y (PROJ-123).
#
# Pass-through for non-commit Bash commands.
# Allows git's own merge/revert subjects ("Merge ..." and 'Revert "..."').
#
# SDD_KIT_COMMIT_STYLE picks the accepted subject form: conventional (default),
# ticket (PROJ-123: subject), either, or off. Unknown values mean conventional.
# Without the variable, commitStyle in .claude/sdd-kit.json applies, including
# {"custom": "<regex>"}, which is matched as a JavaScript regex and never evaluated.
#

set -euo pipefail

INPUT=$(cat)

CMD=$(echo "$INPUT" | jq -r '.tool_input.command // empty')
if [[ -z "$CMD" ]]; then
    exit 0
fi

# Only inspect git commit invocations
if ! echo "$CMD" | grep -qE '(^|[[:space:]&|;])git[[:space:]]+commit\b'; then
    exit 0
fi

# Skip if --amend without -m (using $EDITOR) or interactive
if echo "$CMD" | grep -qE '(\-\-amend)([[:space:]]|$)' && ! echo "$CMD" | grep -qE '(\-m|--message)'; then
    exit 0
fi

# Extract the first -m / --message value after `git commit`. Later -m values are body paragraphs,
# and a quoted message may span lines; the subject is its first line.
MSG=""
BEST=0
AFTER=$CMD
COMMIT_RE='git[[:space:]]+commit(.*)'
if [[ $CMD =~ $COMMIT_RE ]]; then
    AFTER=${BASH_REMATCH[1]}
fi
DQ_RE='(^|[[:space:]])(-[a-zA-Z]*m|--message)(=|[[:space:]]+)"([^"]*)'
SQ_RE="(^|[[:space:]])(-[a-zA-Z]*m|--message)(=|[[:space:]]+)'([^']*)"
BARE_RE='(^|[[:space:]])(-[a-zA-Z]*m|--message)(=|[[:space:]]+)([^"'"'"'[:space:]][^[:space:]]*)'
for re in "$DQ_RE" "$SQ_RE" "$BARE_RE"; do
    if [[ $AFTER =~ $re ]]; then
        # The leftmost flag wins: keep the match that starts earliest in the command.
        PREFIX=${AFTER%%"${BASH_REMATCH[0]}"*}
        if [[ -z "$MSG" || ${#PREFIX} -lt $BEST ]]; then
            MSG=${BASH_REMATCH[4]}
            BEST=${#PREFIX}
        fi
    fi
done

# HEREDOC pattern: "$(cat <<'EOF' ... EOF )" — read first non-empty line after cat <<
if [[ -z "$MSG" ]] && echo "$CMD" | grep -qE 'cat[[:space:]]+<<'; then
    MSG=$(echo "$CMD" | awk '/cat[[:space:]]+<<.*EOF/{found=1; next} found && NF{print; exit}')
fi

if [[ -z "$MSG" ]]; then
    # Can't extract — let it pass; commit-msg git hook (if any) will catch.
    exit 0
fi

SUBJECT=$(printf '%s\n' "$MSG" | head -1)

# git's auto-generated merge and revert subjects are not validated
if [[ $SUBJECT == "Merge "* || $SUBJECT == 'Revert "'* || $SUBJECT == 'Revert \' ]]; then
    exit 0
fi

CC_RE='^(feat|fix|docs|style|refactor|perf|test|build|ci|chore|revert)(\(([a-z0-9_./-]+|[A-Z][A-Z0-9_]+-[0-9]+)\))?!?:[[:space:]]+.+'
TICKET_RE='^[A-Z][A-Z0-9_]+-[0-9]+:? .+'

SETTINGS_JS="$(dirname "${BASH_SOURCE[0]}")/sdd-kit-settings.mjs"
STYLE_SOURCE='SDD_KIT_COMMIT_STYLE'
CUSTOM_RE=''
STYLE=$(printf '%s' "${SDD_KIT_COMMIT_STYLE:-}" | tr '[:upper:]' '[:lower:]' | tr -d '[:space:]')
if [[ -z "${SDD_KIT_COMMIT_STYLE:-}" && -f "$SETTINGS_JS" && -f "${CLAUDE_PROJECT_DIR:-$PWD}/.claude/sdd-kit.json" ]] && ! command -v node >/dev/null 2>&1; then
    echo "sdd-kit: node is not on PATH, so .claude/sdd-kit.json was not read; using SDD_KIT_COMMIT_STYLE or the default style." >&2
fi
if [[ -z "${SDD_KIT_COMMIT_STYLE:-}" && -f "$SETTINGS_JS" && -f "${CLAUDE_PROJECT_DIR:-$PWD}/.claude/sdd-kit.json" ]] && command -v node >/dev/null 2>&1; then
    FILE_STYLE=$(node "$SETTINGS_JS" --get commitStyle || true)
    if [[ $FILE_STYLE == \{* ]]; then
        CUSTOM_RE=$(printf '%s' "$FILE_STYLE" | jq -r '.custom // empty' 2>/dev/null || true)
        STYLE=custom
    else
        STYLE=$(printf '%s' "$FILE_STYLE" | tr '[:upper:]' '[:lower:]' | tr -d '[:space:]')
    fi
    STYLE_SOURCE='commitStyle in .claude/sdd-kit.json'
fi
case "$STYLE" in
    off) exit 0 ;;
    ticket|either|custom) ;;
    *) STYLE=conventional ;;
esac

OK=0
if [[ $STYLE == custom ]]; then
    # The regex and subject travel in the environment, never as argv: node would read a leading-dash
    # regex as its own option. The subject is cut to one past the 72-char limit and the match runs under
    # a time limit so a backtracking pattern cannot stall the commit.
    if ! SDD_RE="$CUSTOM_RE" SDD_SUBJECT="${SUBJECT:0:73}" node -e 'const vm=require("vm");const ok=vm.runInNewContext("new RegExp(re).test(s)",{re:process.env.SDD_RE,s:process.env.SDD_SUBJECT},{timeout:1000});process.exit(ok?0:1)' 2>/dev/null; then
        echo "Blocked: commit subject does not match the custom commit regex $CUSTOM_RE (set as commitStyle in .claude/sdd-kit.json), or the match timed out." >&2
        echo "  Subject: $SUBJECT" >&2
        echo "  Fix: reword the subject to match the regex, or change commitStyle in .claude/sdd-kit.json (SDD_KIT_COMMIT_STYLE overrides it)." >&2
        exit 2
    fi
    OK=1
else
    if [[ $STYLE != ticket ]] && echo "$SUBJECT" | grep -qE "$CC_RE"; then OK=1; fi
    if [[ $STYLE != conventional ]] && echo "$SUBJECT" | grep -qE "$TICKET_RE"; then OK=1; fi
fi

if (( ! OK )); then
    case "$STYLE" in
        ticket)
            echo "Blocked: commit subject does not follow the ticket style ($STYLE_SOURCE=ticket)." >&2
            echo "  Subject: $SUBJECT" >&2
            echo "  Required form: PROJ-123: subject" >&2
            ;;
        either)
            echo "Blocked: commit subject is neither Conventional Commits nor ticket style ($STYLE_SOURCE=either)." >&2
            echo "  Subject: $SUBJECT" >&2
            echo "  Required form: type(scope?): subject, or PROJ-123: subject" >&2
            ;;
        *)
            echo "Blocked: commit subject does not follow Conventional Commits." >&2
            echo "  Subject: $SUBJECT" >&2
            echo "  Required form: type(scope?): subject" >&2
            ;;
    esac
    echo "  Types: feat | fix | docs | style | refactor | perf | test | build | ci | chore | revert" >&2
    echo "  Example: feat(auth): add OAuth2 callback handler" >&2
    echo "  Ticket key: fix(refunds): subject (PROJ-123), or fix(PROJ-123): subject" >&2
    echo "  Fix: set SDD_KIT_COMMIT_STYLE to ticket, either or off to change the accepted style (now: $STYLE)." >&2
    exit 2
fi

# Subject length <= 72
LEN=${#SUBJECT}
if (( LEN > 72 )); then
    echo "Blocked: commit subject is $LEN chars (limit 72). Tighten or move detail to the body." >&2
    exit 2
fi

exit 0
