# Installing SDD Kit

How to install, update, upgrade, and remove the kit in either mode. For your first session after installing, see
[GETTING-STARTED](GETTING-STARTED.md).

Quick start, in Claude Code (plugin mode):

```
/plugin marketplace add stasmarkov/sdd-kit
/plugin install sdd-kit-laravel-nextjs@sdd-kit
```

Or from your project root (file-copy mode): `npx github:stasmarkov/sdd-kit install --project`.
The table under [Choose a mode](#choose-a-mode) covers every scope.

- [Prerequisites](#prerequisites)
- [Choose a mode](#choose-a-mode)
- [Plugin mode](#plugin-mode)
- [File-copy mode](#file-copy-mode)
- [MCP servers](#mcp-servers)
- [Recommended settings](#recommended-settings)
- [Upgrading](#upgrading)
- [Upgrading from 3.x to 4.0](#upgrading-from-3x-to-40)
- [Upgrading from 2.x](#upgrading-from-2x)
- [Upgrading from 1.x](#upgrading-from-1x)
- [Verifying an install](#verifying-an-install)
- [Uninstalling](#uninstalling)
- [Troubleshooting](#troubleshooting)
- [Other hosts (preview)](#other-hosts-preview)

## Prerequisites

| Tool | Needed for |
|------|-----------|
| Claude Code | Everything |
| git | Cloning the repo; `--third-party` fetches pinned skills with it |
| jq | File-copy installer (it refuses to run without it) and the hook scripts in both modes |
| Node.js 22 LTS or later | Both default MCP servers (`context7` and Playwright MCP), the spec board, and the npx install |
| npm 11 or 12 | `npx github:stasmarkov/sdd-kit ...` commands. Node 22 ships npm 10, which is not supported: run `npm i -g npm@11`, or install the plugin instead |
| Google Chrome, or Chromium via `npx playwright install chromium` with `--browser chromium` | Playwright MCP browser checks (Reproduce, Visual, Acceptance); without one they report "not run" |

Install jq with `brew install jq` or `apt-get install jq`.

New to Claude Code? Install it first: [GETTING-STARTED, section 0](GETTING-STARTED.md#0-new-to-claude-code).

## Choose a mode

Two choices decide where the kit lives: the mode (plugin or file copy) and the scope (who gets it).
Pick one mode per project; both ship the same agents, skills, workflows, and hooks.
The plugin commands assume `claude plugin marketplace add stasmarkov/sdd-kit` ran once, and install
the stack-neutral core; add the stack add-ons you need, or install the preset instead (see
[Plugin mode](#plugin-mode)).

| Scope | Who gets it | Plugin mode | File-copy mode | Use when |
|-------|-------------|-------------|----------------|----------|
| user (global) | You, in every project | `claude plugin install sdd-kit@sdd-kit --scope user` | `/path/to/sdd-kit/install.sh --user` | You want the kit everywhere and nothing in the repo |
| project (shared, committed) | Everyone who clones the repo | `claude plugin install sdd-kit@sdd-kit --scope project` | `/path/to/sdd-kit/install.sh --project` from the project root, then commit `.claude/` and the `CLAUDE.md`, `AGENTS.md` and `.mcp.json` it writes there | The team shares one setup |
| local (personal, not committed) | You, in this project only | `claude plugin install sdd-kit@sdd-kit --scope local` | not available | You are trying the kit without touching the repo (in file-copy mode, use `--project` and keep `.claude/`, `CLAUDE.md`, `AGENTS.md` and `.mcp.json` out of git) |

![Plugin installs offer user, project and local scopes, while file-copy installs offer only user and project, and local stays personal and uncommitted.](img/fig-3-scopes.svg)

- **Plugin mode**: install from the marketplace; one pinned version per team, updated with `/plugin`. In Claude Code the same install is `/plugin install sdd-kit@sdd-kit`, which asks for the scope.
- **File-copy mode**: `install.sh` from a clone of `stasmarkov/sdd-kit` (or the npx form below) merges the kit into `.claude/`; you can edit agents and skills in place, and an upgrade backs your edits up before it replaces them.
- The full comparison (hooks, permissions, namespacing, limitations) is in [plugin-mode.md](https://github.com/stasmarkov/sdd-kit/blob/v4.10.0/docs/reference/plugin-mode.md).

## Plugin mode

### Install

```
/plugin marketplace add stasmarkov/sdd-kit
/plugin install sdd-kit-laravel-nextjs@sdd-kit   # preset: core + Laravel + Next.js + devenv
```

The core plugin is stack-neutral. Stack knowledge lives in add-on plugins; the preset
`sdd-kit-laravel-nextjs` installs the core and the Laravel, Next.js and devenv add-ons in one step
(Claude Code resolves its dependencies). To pick pieces yourself, install the core and the add-ons you need:

```
/plugin install sdd-kit@sdd-kit
/plugin install sdd-kit-laravel@sdd-kit  # Laravel agent, skills, hooks
/plugin install sdd-kit-nextjs@sdd-kit   # Next.js agent, skills, hooks
/plugin install sdd-kit-devenv@sdd-kit   # docker and ddev skills
/plugin install sdd-kit-ops@sdd-kit      # deploy, rollback, feature flags, health checks, incidents
/plugin install sdd-kit-ios@sdd-kit      # iOS/Swift agent and skills
/plugin install sdd-kit-react-native@sdd-kit  # React Native (Expo) agent, skill, lint hook
/plugin install sdd-kit-drupal@sdd-kit   # Drupal 10/11 agent, skills, hooks
/plugin install sdd-kit-design@sdd-kit   # UI/UX agent and /design-ui
```

For a stack without an add-on, install the core and describe your stack with `/new-stack`.

![Two plugin commands add the marketplace and install the core plugin, then the health check runs.](img/term-1-install.svg)

To load the plugins from a clone of `stasmarkov/sdd-kit` instead (for example to test a release
before it reaches the marketplace), skip the marketplace and pass `--plugin-dir` once per plugin
directory of the clone (contributors working on the source repo: see
[Building from source](https://github.com/stasmarkov/sdd-kit/blob/v4.10.0/docs/reference/building-from-source.md)):

```bash
claude --plugin-dir /path/to/sdd-kit/plugins/sdd-kit \
       --plugin-dir /path/to/sdd-kit/plugins/sdd-kit-ops
```

### Playwright in plugin mode

The plugin's root `.mcp.json` starts `context7` and Playwright MCP. Claude Code names the tools of a
plugin's own servers `mcp__plugin_sdd-kit_playwright__*`, and the workflows' browser steps accept
both that prefix and `mcp__playwright__*`, so plugin mode needs no `.mcp.json` entry in your project.
The browser checks and their fallbacks are in [MCP-SERVERS](MCP-SERVERS.md#browser-checks).

A file-copy `--project` install writes a `playwright` entry to the project `.mcp.json` instead; a
`--user` install writes none ([Default servers](MCP-SERVERS.md#default-servers)). To pick a
different browser in file-copy mode, add `--browser chromium` (or `msedge`, `firefox`,
`webkit`) to that entry's `args`. In plugin mode the plugin's server and its `args` cannot be edited,
so a different browser needs a whole `playwright` entry of your own in the project `.mcp.json`, with
the kit's pin:

```json
{
  "mcpServers": {
    "playwright": {
      "command": "npx",
      "args": ["-y", "@playwright/mcp@0.0.86", "--headless", "--isolated", "--browser", "chromium"]
    }
  }
}
```

That entry starts a second Playwright server next to the plugin's. Its tools are named
`mcp__playwright__*`, which the browser steps also accept, so a step may use either server; turn
the plugin's server off in `/mcp` when every step must use your browser. Keep the version in step
with the kit's pin when you upgrade.

### Namespacing

One rule: use bare names in both modes (`/sdd`, `/write-spec`, `/framework-doctor`). In plugin
mode, `/sdd-kit:<name>` is needed only when another skill with the same name shadows the
kit's (for example `/sdd-kit:sdd`; add-ons use their own plugin name, such as
`/sdd-kit-ops:deploy`). `Workflow()` calls are the exception: in plugin mode they need the
namespaced name, `Workflow({ name: "sdd-kit:<name>" })`. `/framework-doctor` prints an
"Invoke as" line for your install.

### Project context is not installed

Plugins do not create `CLAUDE.md`, `AGENTS.md`, or `.claude/rules/`. Fetch the templates once from the project root, as shown in [GETTING-STARTED, section 2](GETTING-STARTED.md#2-give-claude-your-project-context).

### Update and uninstall

```
/plugin marketplace update sdd-kit   # refresh the catalog
/plugin update                       # update installed plugins
/plugin uninstall sdd-kit@sdd-kit    # repeat for each add-on
/plugin marketplace remove sdd-kit
```

The shell forms, and the steps for a file-copy install, are in [Upgrading](#upgrading) and [Uninstalling](#uninstalling).

### Mixing plugin and file-copy installs

A global plugin plus a project file-copy install double-loads the kit, and the hooks run twice; pick one mode per project, and see [Mixing plugin and file-copy installs](https://github.com/stasmarkov/sdd-kit/blob/v4.10.0/docs/reference/mixing-install-modes.md) for the fix.

### Team rollout

To pin a reviewed version for a whole team, publish your own marketplace that points at a
release tag and commit. See [team-marketplace.md](https://github.com/stasmarkov/sdd-kit/blob/v4.10.0/docs/reference/team-marketplace.md).

## File-copy mode

```bash
git clone https://github.com/stasmarkov/sdd-kit.git
cd /path/to/your-project
/path/to/sdd-kit/install.sh --project --dry-run   # preview
/path/to/sdd-kit/install.sh --project             # install
```

Run the installer from your project root: `--project` installs into `./.claude` of the
current directory. With no flags it asks where to install, defaults to a full install,
shows the change list, and asks before writing anything.

### Without cloning: npx

From your project root, `npx github:stasmarkov/sdd-kit install --project --dry-run`
previews and `npx github:stasmarkov/sdd-kit install --project` installs; every
`install.sh` flag below works (`--stack`, `--minimal`, `--full`, `--with=ops`, `--yes`, `--user`). It runs
the same `install.sh` as a clone, so the result is identical, and it needs bash, git, jq and
npm 11 or 12. On Windows use Git Bash or WSL, or the plugin.

npm 12 blocks git dependencies unless you allow them, so add `--allow-git=root`:

```bash
npx --allow-git=root github:stasmarkov/sdd-kit install --project --dry-run
npx --allow-git=root github:stasmarkov/sdd-kit install --project
```

Add `#v4.10.0` to pin a release (`npx github:stasmarkov/sdd-kit#v4.10.0 install --project`);
without a tag npx fetches the default branch. npx caches the download. The package is not
published to npm.

### Flags

| Flag | Effect |
|------|--------|
| `--project` | Install into `./.claude` (this project only) |
| `--user` | Install into `~/.claude` (all projects). Paths in installed docs are rewritten to `~/.claude/` |
| `--minimal` | Spec-driven core only: the main-path skills and agents listed under [Minimal vs full](#minimal-vs-full) |
| `--full` | Everything in core. This is the default |
| `--stack=LIST` | Stack add-ons to install, comma-separated, or `none` for core only. Default on a fresh `--project` install: the stack the installer detects in the project root (or one level down when the root matches nothing), else `laravel,nextjs` (see below); `laravel,nextjs` with `--user`; the installed stacks on an upgrade. Other stacks: `drupal`, `ios`, `react-native`. An add-on that is not a stack (`devenv`, `ops`, `design`) is rejected with a hint to use `--with` |
| `--with=LIST` | Add optional add-ons, comma-separated: `devenv`, `ops`, `design`, plus any stack add-on. `--with=none` skips the default `devenv` on a fresh install |
| `--prune` | On an upgrade, remove installed add-ons that are not selected. Without it, flags and prompt answers only add, and unselected add-ons are kept. Modified files are never deleted, and everything removed is backed up |
| `--third-party` | Also install the pinned third-party skills from `share/settings/third-party.json` in the clone (plus the add-ons' `third-party.json` fragments) and print the recommended plugin commands. Policy: [third-party.md](https://github.com/stasmarkov/sdd-kit/blob/v4.10.0/docs/reference/third-party.md) |
| `--host=NAME` | Install for another host instead of Claude Code: `codex` or `cursor` (unverified preview; see [Other hosts](#other-hosts-preview)) |
| `--dry-run` | Print added / updated / removed files and stop. Nothing is written |
| `--yes`, `-y` | Skip the confirmation prompt |
| `--help`, `-h` | Show help |

Examples:

```bash
/path/to/sdd-kit/install.sh --project --full --dry-run
/path/to/sdd-kit/install.sh --project --full
/path/to/sdd-kit/install.sh --project --full --stack=laravel,nextjs --with=ops
/path/to/sdd-kit/install.sh --project --minimal
/path/to/sdd-kit/install.sh --project --with=ops,design
/path/to/sdd-kit/install.sh --user --full --yes
```

### Stacks and add-ons: two axes

`--stack` picks the stack add-ons and `--with` picks the optional ones. They are independent.

- **Fresh `--project` install, no `--stack`:** the installer reads each stack manifest's `markers` and `packages` against the project root: `web/core/lib/Drupal.php`, `core/lib/Drupal.php`, `docroot/core/lib/Drupal.php` or a `composer.json` requiring `drupal/core` or `drupal/core-recommended` means `drupal`, and an `*.xcodeproj` or `Package.swift` means `ios`. When it finds a stack other than Laravel or Next.js it installs the stacks it found and prints `Detected <stack> (<file>)`; at the prompt, Enter takes them. Otherwise, including a tree with only `artisan`, `next.config.*` or `nuxt.config.*`, or with no marker at all, `laravel,nextjs` are installed. When nothing matches at the root, the same markers and packages are tested in each subdirectory one level down (`vendor`, `node_modules` and dot directories are skipped), so a site kept in `site/` prints `Detected drupal (site/composer.json: drupal/core)`; deeper trees need `--stack`. The Codex and Cursor installers and the session-start stack hint detect the same way. Workflows still run from the repo root, so for a site in a subdirectory pass its folder as the backend repo, for example `repos: { backend: "site" }`, so Detect does not have to find it among the directories below the root. `--user` installs and upgrades never detect.
- **`devenv`:** a fresh full install adds it, with or without `--stack` and whatever `--with` names, so `--with=ops` installs laravel, nextjs, devenv and ops, and `--stack=drupal` installs drupal and devenv. `--stack=none` (core only, plus `--with`), `--minimal` and `--with=none` leave it out. `--with=none` applies to a fresh install only; on an upgrade the installer stops with a hint to use `--prune --with=<list>`.
- **`--with` given:** the optional add-ons are the list you pass, plus the devenv rule above.
- **`--stack=none` with a stack add-on in `--with`** is an error.
- **Upgrade:** flags and prompt answers add to what is installed. Add-ons you do not mention are kept (`Keeping installed add-on` in the plan).
- **`--prune`:** makes the installed set exactly your selection: stacks exactly `--stack`, non-stack add-ons exactly `--with` (the installed non-stack set when `--with` is omitted). Removed files are backed up, and files you modified are kept and listed (`Removing add-on '<x>' (--prune)` in the plan).
- **Codex and Cursor** (`--host=codex`, `--host=cursor`) follow the same rules, apart from `--minimal`, `--full` and `--third-party`, which they do not take.

| Add-on | File copy | Skills it adds |
|--------|-----------|----------------|
| `sdd-kit-laravel-nextjs` (preset) | `--stack=laravel,nextjs` | The Laravel and Next.js add-ons below |
| `sdd-kit-laravel` | `--stack=laravel` | `laravel-12`, `pest-3`, `dto-first`, `service-repository` and others |
| `sdd-kit-nextjs` | `--stack=nextjs` | `nextjs-15`, `typescript`, `tailwind-4`, `nextjs-testing` and others |
| `sdd-kit-devenv` | `--with=devenv` | `ddev`, `ddev-worktree`, `docker` |
| `sdd-kit-ops` | `--with=ops` | `deploy`, `rollback`, `feature-flag`, `health-check`, `incident` |
| `sdd-kit-ios` | `--stack=ios` | `ios-native`, `swift-testing` |
| `sdd-kit-react-native` | `--stack=react-native` | `react-native` |
| `sdd-kit-drupal` | `--stack=drupal` | `drupal-11` |
| `sdd-kit-design` | `--with=design` | `design-ui` |

Each add-on installs in plugin mode with `/plugin install <name>@sdd-kit` (listed under [Plugin mode](#plugin-mode)). On a fresh install `--with` also brings the default stacks and `devenv`; add `--stack=none` for core plus that add-on only. Laravel and Next.js are the supported stacks, Drupal, iOS and React Native are early previews, and the roadmap is in the [README](https://github.com/stasmarkov/sdd-kit/blob/v4.10.0/README.md#stacks-and-roadmap). For any other stack, run `/new-stack`.

Add-on templates (for example the Laravel contract-sync template) are staged to `.claude/templates/<addon>/`.
Add-on rules and add-on `third-party.json` fragments are file-copy only: the add-on plugin folders carry them,
but plugin mode does not load them, so copy them from the add-on if you need them. Rules are copied into
`.claude/rules/` only when absent, in project mode.

Non-interactive behaviour: prompts read the terminal device, never stdin. With `--yes`, or when no terminal is
available, nothing is asked and the defaults above apply (pass `--project` or `--user` too). There is no piped
install; clone the repository (or use npx) and run `install.sh` as a command.

### Minimal vs full

| | `--minimal` | `--full` |
|---|---|---|
| Skills | The main path: `sdd`, `product-brief`, `write-spec`, `execute-task`, `simple-task`, `run-tests`, `deep-review`, `open-pr`, `framework-doctor`, `stack-trust` (overlay approvals), `security-audit`, the shared `verification-gates` and `source-verification` references, and the stack-neutral `api-design` and `api-security` | Every core skill ([skill index](https://github.com/stasmarkov/sdd-kit/blob/v4.10.0/docs/reference/skills.md)) |
| Agents | Every agent the main path hands off to: `code-explorer`, `requirements-analyst` (product-brief, write-spec), `test-writer`, `code-quality` (execute-task), `adversarial-reviewer`, `security-auditor` (deep-review), `security-hunter` (security-audit workflow) | Every core agent ([agents index](https://github.com/stasmarkov/sdd-kit/blob/v4.10.0/docs/reference/agents.md)) |
| Not included | Every other core skill and agent, among them the after-`/sdd` commands (`/progress`, `/spec-board`, `/investigate`, `/learn`), `/fix-ci` (the `/sdd` route for red CI), `/lint`, `/write-docs` and `/grade`. Use `--full` if you want them | Included |
| Workflows | All of them: `ship-feature`, `create-spec`, `fix-bug`, `qa-and-docs`, `tech-research`, `greenfield-build`, `security-audit` | Same |
| Templates | Context and spec templates | All templates |
| Hooks | Lifecycle hooks merged into `settings.json` | Same, plus the git/CI scripts in `.claude/hooks/` |
| Also | Settings templates, MCP configs, output styles, hook scripts | Same, plus these docs and the 1.x redirect stubs in `.claude/commands/` |

Stack skills and agents (Laravel, Next.js, Drupal, iOS) ship only through add-ons, never through core. The stack add-ons are staged in full with either choice, apart from their git/CI hook fragments, which `--minimal` leaves out; otherwise `--minimal` only trims core. Add-ons (`--with=`) work with either. Re-run with `--full` at any time to grow a minimal
install. A few agents also preload depth skills that only `--full` ships (`error-handling-patterns`,
`accessibility`); they load when installed and are skipped otherwise.

### Building from source

Contributor topic; it moved to [building-from-source.md](https://github.com/stasmarkov/sdd-kit/blob/v4.10.0/docs/reference/building-from-source.md). Users install with `install.sh` from a clone of `stasmarkov/sdd-kit`, or the npx form above.

### What the installer does

It merges into `.claude/`, keeps files it did not install, reports before writing, backs up every file it overwrites or removes, and keeps a manifest; re-running it is the update path and `--dry-run` shows the diff first. The full list is in [Building from source](https://github.com/stasmarkov/sdd-kit/blob/v4.10.0/docs/reference/building-from-source.md#what-the-installer-does).

## MCP servers

Context7 and Playwright are on by default; optional servers, examples and browser checks are in [MCP-SERVERS](MCP-SERVERS.md).

## Recommended settings

Permissions, sandboxing, stack trust ([manifest format](https://github.com/stasmarkov/sdd-kit/blob/v4.10.0/docs/reference/stack-manifest.md)) and CI logs are in [CONFIGURE](CONFIGURE.md). Pinned third-party skills and the LSP plugins are in [SKILLS-AND-PLUGINS](SKILLS-AND-PLUGINS.md).

### Unattended runs and auto mode

Moved to [CONFIGURE](CONFIGURE.md#unattended-runs-and-auto-mode).

## Upgrading

Update to the current release; the commands are the same in every 3.x or later install:

```bash
claude plugin update sdd-kit@sdd-kit             # plugin mode: repeat for each add-on, then /reload-plugins
git -C /path/to/sdd-kit pull                     # file-copy mode: update your clone first
/path/to/sdd-kit/install.sh --project --dry-run  # file-copy mode, from the project root: preview
/path/to/sdd-kit/install.sh --project            # file-copy mode: apply it
```

With npx, run the [npx commands](#without-cloning-npx) again with `#v<version>` for the release you want, since npx may reuse a cached download.

In plugin mode you can stay in the session: prefix the update with `!` to run it as a shell
command, then run `/reload-plugins` and check the result with `/framework-doctor`.

![In a plugin-mode session, the plugin update runs as a shell command, the plugins reload and the health check passes.](img/term-4-upgrade.svg)

File-copy upgrades back up every file they overwrite or remove to `.claude/.framework-backups/<timestamp>/`,
your edits to kit files included (compare them after the upgrade), keep files the kit did not install,
and add the add-ons you name without removing the others.

## Upgrading from 3.x to 4.0

4.0 adds Codex and Cursor. A Claude Code install behaves as it did in 3.x: names, hooks, trust store and flags are unchanged, and an install with no `--host` produces the same `.claude/` tree. Re-run `install.sh` (use `--dry-run` first) or update the plugin as usual.

If you adopt Codex:

- **Re-trust hooks.** Codex ties trust to each hook's hash, and installing a plugin does not trust its hooks. Open `/hooks` in Codex and approve the kit's hooks after every install or update.
- **Fork runs.** If you ran a fork of the Codex workflow bridge, its `.ai/codex-workflows` runs cannot be resumed by the kit's bridge. Finish them first or start new runs, which are kept under `.ai/workflow-runs/`.
- **Windows.** Codex and Cursor installs are not supported on Windows. Use WSL, or stay on Claude Code there.

## Upgrading from 2.x

Moved to [Upgrading from 1.x and 2.x](https://github.com/stasmarkov/sdd-kit/blob/v4.10.0/docs/reference/upgrading-from-1x-and-2x.md#from-2x).

## Upgrading from 1.x

Moved to [Upgrading from 1.x and 2.x](https://github.com/stasmarkov/sdd-kit/blob/v4.10.0/docs/reference/upgrading-from-1x-and-2x.md#from-1x).

## Verifying an install

| Check | What it tells you |
|-------|-------------------|
| `/framework-doctor` | Directory layout, flat skill discovery, manifest drift, workflow name collisions, MCP config, and that hooks are wired and actually fire (it sends a harmless payload that must be blocked) |
| `/hooks` | Active hooks and where they come from |
| `/memory` | Loaded `CLAUDE.md`, `AGENTS.md`, and rules files |
| `/plugin` → **Errors** tab | Plugin components that failed to load (plugin mode) |
| `claude plugin validate <path>` | Manifest and frontmatter problems in a plugin directory |

The hooks themselves are documented in [src/hooks/README.md](https://github.com/stasmarkov/sdd-kit/blob/v4.10.0/share/hooks/README.md).

## Uninstalling

**Plugin mode:** `/plugin uninstall sdd-kit@sdd-kit` and the same for each add-on you installed
(or for the preset, `sdd-kit-laravel-nextjs@sdd-kit`), then `claude plugin prune` (with the same `--scope` you installed with) to remove the
add-ons a preset installed as its dependencies.

**File-copy mode:** a Claude Code install has no `--uninstall` flag (Codex and Cursor installs take one). The manifest lists every file the kit
installed (second column), relative to `.claude/`:

```bash
cd .claude            # ~/.claude for a --user install
awk '{print $2}' .framework-manifest | xargs rm -f
find agents skills commands templates hooks docs workflows settings mcp-configs \
     output-styles scripts stacks -type d -empty -delete 2>/dev/null
rm -f .framework-manifest .framework-version
```

Then remove the kit's hook entries and `statusLine` from `settings.json` (or restore the
`settings.json.backup.<timestamp>` taken at install). When there is no backup, the installer
created `settings.json` from its template: delete the file, or remove the hooks, `statusLine` and the
empty `permissions` lists it added. Remove the `context7` and `playwright`
entries from `.mcp.json` if you don't want them. `CLAUDE.md`, `AGENTS.md`, and `.claude/rules/` are yours
after creation; keep or delete them. Files the installer overwrote or removed on its last run
are in `.claude/.framework-backups/<timestamp>/` if you need to restore them.

## Troubleshooting

Messages, hooks, MCP servers, discovery and workflow problems are in [TROUBLESHOOTING](TROUBLESHOOTING.md).

## Other hosts (preview)

Codex and Cursor are unverified previews. Their plugin and file-copy installs (`install.sh --host codex` or `--host cursor`) are in [hosts.md](https://github.com/stasmarkov/sdd-kit/blob/v4.10.0/docs/reference/hosts.md#install-on-codex-and-cursor).

### Codex

See [Install on Codex](https://github.com/stasmarkov/sdd-kit/blob/v4.10.0/docs/reference/hosts.md#codex).

### Cursor

See [Install on Cursor](https://github.com/stasmarkov/sdd-kit/blob/v4.10.0/docs/reference/hosts.md#cursor).
