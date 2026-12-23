# Plugin mode vs file-copy mode

SDD Kit installs in two ways. Both ship the same agents, skills, workflows, and hook
scripts, but Claude Code treats plugin components differently from project files. This page
covers what changes and which guardrails need extra care.

This page is about Claude Code. For Codex and Cursor, see [hosts.md](hosts.md); their plugin and file-copy installs are in [hosts.md](hosts.md#install-on-codex-and-cursor).

## Choosing a mode

| | Plugin mode | File-copy mode |
|---|---|---|
| Install | `/plugin marketplace add <repo>` then `/plugin install <name>@sdd-kit`, or `claude --plugin-dir <path>` | `/path/to/sdd-kit/install.sh --project` (or `--user`) |
| Updates | `/plugin update`, same version for the whole team | Re-run the installer; `--dry-run` shows the diff |
| Hooks | `hooks/hooks.json` with `${CLAUDE_PLUGIN_ROOT}` | `.claude/settings.json` with `$CLAUDE_PROJECT_DIR` |
| Permissions and env | Not applied from the plugin (see below) | `.claude/settings.json` |
| MCP servers | The plugin's root `.mcp.json` starts `context7` and Playwright MCP; the workflows' browser steps use it with no project entry, see [Playwright in plugin mode](installation.md#playwright-in-plugin-mode) | Project `.mcp.json` with the same two, merged, never overwritten |
| Names | Bare: `/sdd` (namespaced `/sdd-kit:sdd` only for a shadowed name) | Bare: `/sdd` |
| Project context | `CLAUDE.md`, `AGENTS.md`, and `.claude/rules/` are **not** installed | Installer creates them from templates when absent (`--project` only) |
| Best for | Teams that want one pinned version | Projects that customize agents, or need agent-level guardrails |

You can combine them: install the plugin for components, then fetch the project-context
templates once, as in [GETTING-STARTED, section 2](getting-started.md#2-give-claude-your-project-context). Plugins never load a `CLAUDE.md` from the plugin itself, so
project context always lives in the project.

## Add-on plugins

The marketplace publishes the core plugin and the optional add-ons; the install commands are in [INSTALLATION.md](installation.md#plugin-mode).

In file-copy mode the same add-ons install with `/path/to/sdd-kit/install.sh --project --stack=laravel,nextjs --with=ops`. Stack add-on skills are namespaced by their own plugin, for example `/sdd-kit-laravel:laravel-12`. Rules and third-party fragments of an add-on are file-copy only.

Every plugin component is namespaced under its plugin name, and you type the bare skill name (`/sdd`); use the namespaced form only when another skill shadows it ([naming rule](installation.md#namespacing)):

- Skills: `<plugin>:<skill>`, for example `/sdd-kit:sdd` or
  `/sdd-kit-ops:deploy`.
- Agents: `<plugin>:<agent>`. Skills and agents are one level deep, so
  `src/agents/adversarial-reviewer.md` loads as `sdd-kit:adversarial-reviewer`. Workflows try
  the form that matches the detected install first (the namespaced name for a core agent, and
  for a stack specialist in plugin mode, whose plugin comes from the stack manifest's
  `agent.plugin`), then the other form, so they work in both modes. A script that names an agent
  exactly must use the scoped name in plugin mode.

## Limitation: ignored agent frontmatter

Claude Code ignores these frontmatter fields on agents loaded from a plugin:

- `hooks`
- `mcpServers`
- `permissionMode`
- `initialPrompt`

The agent still loads; the field silently has no effect. Anything security-sensitive placed
there (a Bash guard that blocks `migrate:fresh`, a read-only `permissionMode: plan` reviewer,
an agent-only MCP server) is **off** in plugin mode.

**Kit status.** No agent in `src/agents/` or `src/plugins/*/agents/` currently uses
these fields, so nothing breaks today. To re-check:

```bash
grep -rlE '^(hooks|mcpServers|permissionMode|initialPrompt):' src/agents src/plugins/*/agents
```

**Rule for new agents.** Don't put guardrails in agent frontmatter. Put them in:

1. **Global hooks** in `hooks/hooks.json` (plugin) / `.claude/settings.json` (file-copy).
   Plugin hooks work in plugin mode and apply to the whole session, including subagents.
2. **`tools` / `disallowedTools`** in agent frontmatter. These are honored in plugin mode,
   so a read-only reviewer should drop `Write`/`Edit`/`Bash` instead of relying on `permissionMode`.
3. **File-copy install** for the rare agent that truly needs its own hooks or MCP servers.
   Document that requirement in the agent's description.

## Limitation: no plugin permissions or env

A plugin's root `settings.json` only applies `agent` and `subagentStatusLine`; other keys are
dropped at load, so the kit ships none. The permissions lists and `env` of your project are
yours to set.

The global hooks still run, so command blocking goes through `scripts/block-dangerous.sh`
in both modes. To add a deny list, put it in the project's `.claude/settings.json` (shared
with the team) or `~/.claude/settings.json` (personal); the stack-neutral entries are in
[CONFIGURE, Permissions and sandboxing](configure.md#permissions-and-sandboxing).

## Hooks that run in both modes

All of the kit's hooks are global, so plugin mode keeps them: the core's in `hooks/hooks.json`
and each add-on's in its own `hooks/hooks.json`. Every hook, with what it does and how to tune or
disable it, is in [src/hooks/README.md](https://github.com/stasmarkov/sdd-kit/blob/v4.10.0/share/hooks/README.md).

## Verifying an install

The checks for both modes are in [INSTALLATION, Verifying an install](installation.md#verifying-an-install).
