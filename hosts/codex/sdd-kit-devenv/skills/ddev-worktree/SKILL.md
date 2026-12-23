---
name: ddev-worktree
description: Makes, lists and removes a separate copy of a DDEV project (git worktree, own DDEV project, address and database) for urgent work while another session is busy.
argument-hint: "<name> | list | remove <name> | leftovers"
allowed-tools: Bash, Read
disable-model-invocation: true
metadata:
  version: "1.0"
  last_verified: "2026-12-22"
  next_review: "2027-03-22"
  targets: "git 2.31+; DDEV 1.25.4+; Python 3.9+"
---
Relative paths in this skill (scripts/..., ../other-skill/..., ../../runtime/...) are relative to the directory that holds this SKILL.md, not to the project directory; resolve them against it before running a command.


# DDEV worktree copy

A copy is a git worktree with its own DDEV project, address and database. The original keeps its folder, branch and containers. Needs git 2.31+, DDEV 1.25.4+, Python 3.9+ and Docker.

What changes in a copy, `.ddev-worktree.json`, limits and safety: [references/guide.md](references/guide.md).

## Script

Run it from inside the project:

```bash
python3 "scripts/ddev-worktree" <command>
```

A relative script path, or one that was not expanded (it shows up literally or as `/scripts/...`), is relative to the folder this SKILL.md was loaded from: use that folder's absolute path. If you do not know the folder, stop and ask the user for it. Do not search for the script: a project can hold a file with the same name. Keep the project as the working directory.

## Rules

- Never run `ddev start`, `ddev stop` or `ddev restart`, on the original or any other project.
- Delete only through the script, never with `ddev delete`, `docker` or `rm`.
- Each confirmation covers one command. Ask again for the next one.
- When the script stops with a message, show it and do not work around it.
- Quote every name and path you pass to the shell.

## new

For `/ddev-worktree <name>`:

1. Check that the repository has `.ddev/config.yaml` (it may be in a subfolder). Without it, stop.
2. In the folder that holds `.ddev`, run `ddev describe -j` and read `raw.status`. If it is not `running`, stop and say: Start it with `ddev start` in <folder>, or use `--db empty` or `--db <snapshot>`. Go on only when the user chose one of those two, and pass it to both runs below.
3. Run `python3 "scripts/ddev-worktree" new <name> --dry-run`.
4. Show the dry-run output to the user, every `Runs:` line included: those commands come from the branch. Ask whether to make this copy, and wait for the answer.
5. Run `python3 "scripts/ddev-worktree" new <name> --no-fetch`, so that it starts from the commit the user saw. It can take several minutes, so give it a long timeout or run it in the background.
6. From the script's output, report the copy's folder, primary URL (the `Ready:` line) and branch, plus every `Note:` line. Tell the user to start a new session in that folder (the `Next:` line).

If the last line says the setup did not finish, the copy is running: report the error and leave the copy in place.

Pass on `--base`, `--branch`, `--db` and `--no-fetch` when the user gives them. When the script asks for `--ddev-dir`, it goes before the command: `... ddev-worktree" --ddev-dir <folder> new <name>`.

## list

For `/ddev-worktree list`, run `python3 "scripts/ddev-worktree" list` and show the output.

## remove

For `/ddev-worktree remove <name>`:

1. Run `python3 "scripts/ddev-worktree" remove <name>`. Without `--yes` it only shows what would go.
2. Show the preview output to the user. Say that files git ignores inside the copy, database snapshots made there included, go with the folder and are not listed.
3. Only after the user agrees in this turn, run the same command with `--yes`.

Add `--discard-changes` only when the user names it. If there is uncommitted work, show it and let the user decide.

## leftovers

For `/ddev-worktree leftovers`:

1. Run `python3 "scripts/ddev-worktree" leftovers` and show the output.
2. If it lists something, ask whether to delete it. Only after the user agrees, run it again with `--remove --yes`.

A `Skipped` line (exit code 1) means a folder holds files that someone put there. Tell the user which folder. Do not move or delete those files yourself.
