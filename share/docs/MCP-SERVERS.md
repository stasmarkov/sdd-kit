# MCP servers

Which MCP servers the kit enables, how to add the optional ones and how browser checks use them.

```
claude mcp list
```

`claude mcp list` shows what is connected and whether each server started; `/mcp` shows the same inside a session.

## Default servers

The kit enables two servers by default:

- `context7`: current library and framework docs.
- `playwright`: [Playwright MCP](https://github.com/microsoft/playwright-mcp), pinned to one
  version and started with `--headless --isolated` (no visible window, no profile kept
  between runs). In a file-copy install, remove `--headless` from its entry in `.mcp.json` to
  watch the browser; in plugin mode the plugin's entry cannot be edited, see
  [Playwright in plugin mode](INSTALLATION.md#playwright-in-plugin-mode).

![Claude Code connects the session to two default MCP servers and a set of optional ones, each exposing tools.](img/fig-4-mcp-servers.svg)

The plugin and a file-copy `--project` install (which writes them to the project `.mcp.json`)
start both. A `--user` install writes no `.mcp.json`: run the two commands it prints, which
you can also copy from here:

```bash
claude mcp add --scope user context7 -- npx -y @upstash/context7-mcp
claude mcp add --scope user playwright -- npx -y @playwright/mcp@0.0.86 --headless --isolated
```

## Optional servers

Everything else is opt-in. The core's optional servers are in `mcp-configs/development.json`:
`.claude/mcp-configs/` after a file-copy install (`~/.claude/mcp-configs/` with `--user`), or
`share/mcp-configs/` in a clone of `stasmarkov/sdd-kit` for plugin users. An add-on lists its
own servers in `mcp-configs/<add-on>/development.json` of an install (`plugins/sdd-kit-<add-on>/mcp-configs/`
in the clone). To enable one, copy its block into your project `.mcp.json` under `mcpServers`
(leave out the `description` key, which only documents the entry), or add it with `claude mcp add`.
Claude Code asks you to approve a new project server; start a new session and check it with `/mcp`.

| Server | When to use | Requires | Ships with |
|--------|-------------|----------|------------|
| `phpstorm` | You work in PhpStorm and want IDE symbols, inspections, refactorings, and DB access | PhpStorm MCP server enabled; copy the exact SSE URL from Settings > Tools > MCP Server | core |
| `serena` | Semantic code navigation on a large codebase without an IDE | [uv](https://docs.astral.sh/uv/), then `uv tool install -p 3.13 serena-agent` | core |
| `laravel-boost` | Laravel-aware tools for the running app | `composer require laravel/boost --dev` | Laravel add-on |
| `github` | Working with PRs, issues, and releases from the session | `GITHUB_TOKEN` in your environment | core |
| `obsidian` | Syncing specs and docs to an Obsidian vault (`/sync-obsidian`) | Obsidian Local REST API plugin with its non-encrypted HTTP server on; `OBSIDIAN_API_KEY` | core |
| `sequential-thinking` | Structured multi-step reasoning; rarely needed with current models | Node.js | core |

`mcp-configs/production.json` holds the servers for operations work (Sentry and Datadog, plus context7 and github); the Next.js
add-on adds Vercel in its own `production.json`. Sentry, Datadog and Vercel are remote servers: you sign in with OAuth in the
browser, so they need no token. Datadog's default site is US1; for another site use its URL: https://mcp.datadoghq.com/v1/mcp (US1), https://mcp.us3.datadoghq.com/v1/mcp (US3), https://mcp.us5.datadoghq.com/v1/mcp (US5), https://mcp.datadoghq.eu/v1/mcp (EU1), https://mcp.ap1.datadoghq.com/v1/mcp (AP1), https://mcp.ap2.datadoghq.com/v1/mcp (AP2) or https://mcp.uk1.datadoghq.com/v1/mcp (UK1).

The kit does not ship a Slack server. Slack's own MCP server needs your own registered Slack app; follow
[Slack's guide](https://docs.slack.dev/ai/mcp-server/) to set it up.

Enable a server with one of these commands, run from your project root:

```bash
claude mcp add --scope project --transport sse phpstorm http://localhost:64342/sse
claude mcp add --scope project serena -- serena start-mcp-server --context claude-code --project-from-cwd
claude mcp add --scope project laravel-boost -- php artisan boost:mcp
claude mcp add --scope project --transport http github https://api.githubcopilot.com/mcp/ \
  --header 'Authorization: Bearer ${GITHUB_TOKEN}'
claude mcp add --scope project obsidian -e 'OBSIDIAN_API_KEY=${OBSIDIAN_API_KEY}' \
  -e OBSIDIAN_BASE_URL=http://127.0.0.1:27123 -- npx -y obsidian-mcp-server
claude mcp add --scope project --transport http sentry https://mcp.sentry.dev/mcp
claude mcp add --scope project --transport http datadog https://mcp.datadoghq.com/v1/mcp
claude mcp add --scope project --transport http vercel https://mcp.vercel.com
claude mcp add --scope project sequential-thinking -- npx -y @modelcontextprotocol/server-sequential-thinking
```

The single quotes keep `${GITHUB_TOKEN}` and `${OBSIDIAN_API_KEY}` unexpanded, so `.mcp.json`, which is usually committed,
holds the variable and not the token. Keep every secret in an environment variable this way.

## Browser checks

When a workflow's Reproduce or Acceptance step needs a browser, it
drives it with Playwright MCP: it asserts on the page's accessibility snapshot and checks console
errors and failed network requests on every page. When the Playwright tools are unavailable,
the workflow agent falls back to Claude in Chrome, and when neither is available the check is reported
as "not run", never as passed. In `ship-feature` the Acceptance walk includes the
visual checks when UI files changed, and one step before the build saves pictures of the affected
pages to compare with, unless the task names a design. Playwright needs Google Chrome, or Chromium with
`--browser chromium` (see [Prerequisites](INSTALLATION.md#prerequisites)). For a stack that
declares E2E tests (the Next.js add-on) Playwright is also a quality gate, and when
`playwright.config.*` exists `ship-feature` turns the acceptance walk into an
`e2e/<spec>.spec.ts` test traced to the acceptance criteria (`{ e2e: false }` skips it).

Rare topics: [Playwright in plugin mode](INSTALLATION.md#playwright-in-plugin-mode), [third-party risk notes](https://github.com/stasmarkov/sdd-kit/blob/v4.11.0/docs/reference/third-party.md).
