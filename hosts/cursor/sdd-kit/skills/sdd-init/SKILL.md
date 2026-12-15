---
name: sdd-init
description: Use once per project to create .cursor/sdd-kit.json, the one settings file for repos, dev URLs, commit style and cost profile. Asks three questions with detected defaults, shows the file, then writes it.
allowed-tools: Read, Write, Glob, Grep, Bash, AskUserQuestion, Skill
disable-model-invocation: true
license: Apache-2.0
metadata:
  version: "1.0"
---
Relative paths in this skill (scripts/..., ../other-skill/..., ../../runtime/...) are relative to the directory that holds this SKILL.md, not to the project directory; resolve them against it before running a command.


# /sdd-init

Creates `.cursor/sdd-kit.json` for this project. Keys and precedence: the Configure page of the docs site, <https://stasmarkov.github.io/sdd-kit/reference/configure.html> (a full install also has `.cursor/docs/CONFIGURE.md`). The file never holds secrets.

## Steps

1. **Detect.** Read any existing `.cursor/sdd-kit.json`. Find the repos the way `/sdd` does: the current folder when it has `.git`, otherwise sibling folders that each have `.git` (a workspace). Take each repo's role and dev URL from its stack manifest and project files. Detect the commit style from the last 20 commits (`git log -20 --format=%s`): when at least 80% start with a ticket key (`PROJ-123: `), the default is `ticket`; when at least 80% follow Conventional Commits, `conventional`; otherwise `either`.
2. **Ask three questions** with AskUserQuestion, the detected value first in each:
   1. **Repos and dev URLs**: a single repo or a workspace, with the role (`backend`, `frontend`, `fullstack`) and dev URL of each.
   2. **Commit style**: `conventional`, `ticket` (`PROJ-123: subject`), `either`, `off`, or a custom regex (the `custom` form), written as `{ "custom": "<regex>" }` (at most 200 characters; it is only matched, never run).
   3. **Cost profile**: `quick` or `standard`, and the agent cap. Recommend `quick` with the default cap.

   `testFirst`, `protectedBranches` and `prBase` are not asked. Write them only when an env var (`SDD_KIT_TEST_FIRST`, `SDD_KIT_PROTECTED_BRANCHES`) or `open-pr.base` in `AGENTS.md` already sets them.
3. **Show the file before writing** it, as the exact JSON, with `"$schema"` pointing at the kit schema. Ask the user to confirm.
4. **Write it, then validate it.** Never overwrite an existing `.cursor/sdd-kit.json` without asking: when one exists, show the difference and ask whether to replace it, merge the answers into it, or stop. After writing, run `node <path to sdd-kit-settings.mjs> --dir <folder>` (`scripts/sdd-kit-settings.mjs` in the kit) and read its `problems` list: fix any reported value (for example a custom regex that does not compile or exceeds 200 characters, or a second backend repo) with the user before finishing.
5. **Workspace only.** When step 1 found a workspace (a folder with no `.git` that holds the repos), also offer to write the workspace `AGENTS.md` from the bundled template `assets/AGENTS.md`, filled with the repos found. Write it only when none exists; if one exists, leave it untouched and say so.
6. The skill ends by running `/framework-doctor` and reporting its result.
