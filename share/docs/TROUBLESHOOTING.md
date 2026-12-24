# Troubleshooting

Start here when a command, hook, server or workflow does not behave. Run the doctor first:

```
/framework-doctor
```

`/framework-doctor` reports missing, misplaced or colliding kit files, files changed since the
install (file-copy mode) and hooks that do not fire. To see what re-running the installer would
change, preview it from your project root with the same flags you installed with:
`/path/to/sdd-kit/install.sh --project --dry-run`, or
`npx github:stasmarkov/sdd-kit install --project --dry-run` (add `--allow-git=root` after `npx`
where [Without cloning: npx](INSTALLATION.md#without-cloning-npx) says so).

| Message | Cause and fix |
|---------|---------------|
| `not run (untrusted manifest)` | The stack manifest is not trusted on this machine. Run `/stack-trust`, then rerun |
| `not run (requires ...)` | The gate's tools or config are missing; install them, or fix the stack's gate setup, then rerun |
| `not run (<tool> not installed)` | The gate's tool is not in the project (the stack manifest names it); install it as a dev dependency, then rerun |
| `not run (<wrapper> not running)` | The dev environment wrapper is not started. Start it, then rerun |
| `url argument is not a local dev URL — ignored` | Pass a local dev URL; the message lists the hosts it accepts: `localhost`, `*.test` and the dev hosts the kit's stack add-ons declare |
| `Unknown command` | Claude Code does not know that name. Plugin mode: check in `/plugin` that `sdd-kit` and the add-on are installed and enabled, then `/reload-plugins`; `/sdd-kit:<name>` is needed only when another skill shadows the name. File-copy mode: the kit is not installed in this project, or the command comes from an add-on you have not installed (`/deploy`, `/design-ui`). The npx launcher prints its own `Unknown command` for a launcher command it lacks; run `npx github:stasmarkov/sdd-kit help` |
| `Unknown skill` | Plugin mode: as above, or try `/sdd-kit:<name>` (see [Namespacing](INSTALLATION.md#namespacing)). File-copy mode: the skill must be at `.claude/skills/<name>/SKILL.md`, one level deep; Claude Code does not discover nested folders, which also applies to skills you add to `~/.claude/skills` by hand. Add-on skills need the add-on installed. `/framework-doctor` checks the install's own skills folder |

**Hooks don't fire.** Check `jq --version`: both the installer and the hook scripts need it.
If the installer printed "Hooks were NOT installed", `settings.json` was probably invalid JSON;
fix it and re-run. Then run `/hooks` and `/framework-doctor`. In plugin mode hooks come from
the plugin's `hooks/hooks.json`, not your `settings.json`.

**Bash is blocked while a safety hook crashes.** `block-dangerous.sh` and `check-commit-msg.sh` use `onFailure: "block"`, so a crash blocks Bash instead of skipping the check. Install `jq` and `node`, check that the script path in the hook entry exists, or set `"disableAllHooks": true` temporarily and remove it afterwards ([CONFIGURE.md](CONFIGURE.md#bash-is-blocked-while-a-safety-hook-crashes)).

**The installer stops with "jq is required".** Install jq (`brew install jq` or `apt-get install jq`); the hook scripts need it too.

**An old 1.x command name is not found.** The 1.x names redirect to the current skill and go in a later release; the 2.0.0 entry of the [CHANGELOG](https://github.com/stasmarkov/sdd-kit/blob/v4.11.0/CHANGELOG.md) lists the renames. The old create-spec name, for instance, is now `/write-spec`.

**Spec ids collide.** Use a ticket key (`spec-PROJ-123-...`) or let the timestamp id apply; never number specs by hand ([Spec IDs](https://github.com/stasmarkov/sdd-kit/blob/v4.11.0/docs/reference/specification-system.md#spec-ids-and-folder-names)).

**A workflow ran on the wrong model.** Phases use tiers (`deep`, `standard`, `light`). Pin a model per tier for one run with the `models` argument of a workflow ([Workflow() arguments](USAGE-EXAMPLES.md#running-workflows-directly)); where the current model IDs are listed is in [effort-guidelines.md](https://github.com/stasmarkov/sdd-kit/blob/v4.11.0/docs/reference/effort-guidelines.md).

**An MCP server doesn't start.** `context7` and other `npx` servers need Node.js on the `PATH`
Claude Code sees. Run `claude mcp list` to see status, and check the server's requirement in
the [MCP table](MCP-SERVERS.md) (uv for Serena, the package a stack server needs, the
env var for GitHub/Obsidian). In user mode `.mcp.json` is not written; run the
`claude mcp add` command the installer printed.

**Browser checks say "not run".** Neither Playwright MCP nor the Claude in Chrome fallback was
available to the workflow. Run `claude mcp list` and look for `playwright` ([Default servers](MCP-SERVERS.md#default-servers)
covers starting it). If the server is connected but cannot launch a browser, choose one you have
with its `--browser` option; in plugin mode that needs your own `playwright` entry, see
[Playwright in plugin mode](INSTALLATION.md#playwright-in-plugin-mode).

**The spec board shows no specs.** It reads `./.ai/specs` of the current directory and prints
`no spec directory found (looked for ...)` when that folder is missing. Run it from the repo root,
or pass the spec folders: `/spec-board api/.ai/specs web/.ai/specs` (or the same arguments after
`npx github:stasmarkov/sdd-kit spec-board`). The live board keeps serving and updates once the
folder exists; with `--out` or `--json` the same message is an error and the exit code is 1.

**A workflow isn't found.** File-copy installs put workflows in `.claude/workflows/` (or
`~/.claude/workflows/` with `--user`); confirm the files are there. In plugin mode `Workflow()`
needs the namespaced name ([Namespacing](INSTALLATION.md#namespacing)). A copied workflow that kept a
kit `meta.name` collides with the original, and `/framework-doctor` reports it. To build an
existing spec, go through `/sdd` or pass `{ spec: "<ref>" }` ([Workflow() arguments](USAGE-EXAMPLES.md#running-workflows-directly)).

**Workflow tool unavailable.** Workflows are switched off. Check `disableWorkflows` in settings,
the `CLAUDE_CODE_DISABLE_WORKFLOWS` environment variable, an administrator or organization
toggle, and on a Pro plan the `/config` toggle. `claude -p` (headless) also needs an allow rule
for the `Workflow` tool. Without the tool, run the steps through the skills: `/write-spec`, then
`/execute-task` for each task of the spec, or `/simple-task` for a small change.

**A relaunch says nothing to resume.** The run id belongs to a session that is gone: start a new
run with the same `args`, or reopen that session first ([When a run stops](USAGE-EXAMPLES.md#when-a-run-stops)).

**Something else.** Run `/framework-doctor --verbose` to see every check, not only the warnings
and failures.

Rare topics: [mixing plugin and file-copy installs](https://github.com/stasmarkov/sdd-kit/blob/v4.11.0/docs/reference/mixing-install-modes.md), [other hosts](https://github.com/stasmarkov/sdd-kit/blob/v4.11.0/docs/reference/hosts.md).
