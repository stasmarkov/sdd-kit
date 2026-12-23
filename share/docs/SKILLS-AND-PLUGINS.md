# External skills and plugins

How to add the skills and plugins that the kit recommends but does not ship, all listed in a reviewed manifest.

```bash
cd /path/to/your-project
/path/to/sdd-kit/install.sh --project --third-party
```

Run it from your project root with the path to your clone of `stasmarkov/sdd-kit` (or
`npx github:stasmarkov/sdd-kit install --project --third-party`). `--third-party` is not a
separate step: the installer first installs or updates the kit, asks before it writes, and then
fetches the pinned skills with git, so it needs git and network access. `--dry-run` stops before
that last step and does not preview it. The installer prints the plugin commands and never runs
them: installing a plugin is a decision for each user or team.

## What gets installed

The manifest is `share/settings/third-party.json` in your clone, plus the `third-party.json` fragment of each
installed add-on that has one. Every entry with `status: "pinned"` is installed into the install's `skills/` folder (`.claude/skills/`, or `~/.claude/skills/` with `--user`):
today `impeccable` (high risk: it pre-approves Bash and calls outside services), `stripe-best-practices`
and `upgrade-stripe`. A pinned entry records its source, commit, license and risk notes; a `manual`
entry is reviewed but left for you to install, and an `unverified` one is listed and skipped. The
current status of each entry and the review checklist are in the [third-party review policy](https://github.com/stasmarkov/sdd-kit/blob/v4.10.0/docs/reference/third-party.md).

- Where to install and what to read first are rules 4 and 5 of the [review policy](https://github.com/stasmarkov/sdd-kit/blob/v4.10.0/docs/reference/third-party.md).
- To update one, change its pinned ref in the manifest after review and re-run the same command; never let a skill update itself.
- A re-run moves the previous copy to `.claude/skills/<name>.backup.<stamp>`. Delete that folder once the new copy works, so Claude Code does not load both.

**Plugin mode.** The plugin does not ship the installer step. With a clone of `stasmarkov/sdd-kit`
at `/path/to/sdd-kit`, run this from your project root (not `install.sh`, which would add a
file-copy install next to the plugin):

```bash
/path/to/sdd-kit/share/scripts/install-third-party.sh /path/to/sdd-kit/share/settings/third-party.json .claude/skills
```

**Code intelligence (LSP).** The `php-lsp` and `typescript-lsp` plugins give Claude
post-edit diagnostics (type errors, missing imports) and precise navigation instead of
grep-only search. Stack add-ons list them in their `third-party.json`. In a file-copy install,
`--third-party` prints the matching `claude plugin install` lines for the add-ons you
installed; the plugin-mode command above reads only the core manifest, so in plugin mode run them
yourself inside Claude Code:

```
/plugin install php-lsp@claude-plugins-official
/plugin install typescript-lsp@claude-plugins-official
```

Each needs its language server installed globally and on the `PATH`: `intelephense` for
`php-lsp`, `typescript-language-server` for `typescript-lsp`.

## Kit-reviewed picks

Every entry below is in a reviewed manifest. Read the [third-party review policy](https://github.com/stasmarkov/sdd-kit/blob/v4.10.0/docs/reference/third-party.md) before you install any of them.

| Entry | What it is and how it installs | Ships with |
|-------|--------------------------------|------------|
| `impeccable` | Skill: Frontend design, critique, audit, and polish suite. `install.sh --project --third-party` (plugin mode: `share/scripts/install-third-party.sh`), pinned at [`8a0e198da34e`](https://github.com/pbakaus/impeccable/tree/8a0e198da34ebc5b936a9d5975fb7a3b1cf353b7/.claude/skills/impeccable); license Apache-2.0, risk high | core |
| `stripe-best-practices` | Skill: Stripe integration decisions: Checkout Sessions vs PaymentIntents, Connect, Billing, Tax, webhooks, key handling. `install.sh --project --third-party` (plugin mode: `share/scripts/install-third-party.sh`), pinned at [`a8813a705651`](https://github.com/stripe/ai/tree/a8813a705651eaa68fab38943527a786ea5b411a/providers/claude/plugin/skills/stripe-best-practices); license MIT, risk low | core |
| `upgrade-stripe` | Skill: Upgrading Stripe API versions and SDKs (server, Stripe.js, mobile). `install.sh --project --third-party` (plugin mode: `share/scripts/install-third-party.sh`), pinned at [`a8813a705651`](https://github.com/stripe/ai/tree/a8813a705651eaa68fab38943527a786ea5b411a/providers/claude/plugin/skills/upgrade-stripe); license MIT, risk low | core |
| `stripe-projects` | Skill: Stripe Projects CLI for provisioning a software stack. Install by hand; read it first: [source](https://github.com/stripe/ai/tree/a8813a705651eaa68fab38943527a786ea5b411a/providers/claude/plugin/skills/stripe-projects); license MIT, risk medium | core |
| `figma` | Plugin: Design-to-code with Figma tokens and screenshots. `claude plugin install figma@claude-plugins-official`, version 2.1.30 | core |
| `frontend-design` | Plugin: Production-grade frontend design guidance. `claude plugin install frontend-design@claude-plugins-official` | core |
| `postman` | Plugin: API collections, mocks, tests, monitors. `claude plugin install postman@claude-plugins-official`, version 2.0.1 | core |
| `context7` | Plugin: Current library documentation. `claude plugin install context7@claude-plugins-official` | core |
| `phpstorm-plugin` | Plugin: Code review and project guide via the IDE. `claude plugin marketplace add jetbrains/phpstorm-claude-marketplace`, then `claude plugin install phpstorm-plugin@phpstorm-marketplace`, version 1.0.0 | core |
| `caveman` | Plugin: Compressed output style; ships hooks and a status line. `claude plugin marketplace add JuliusBrussee/caveman`, then `claude plugin install caveman@caveman` | core |
| `security-guidance` | Plugin: Reviews each change for common vulnerabilities and fixes in-session — complements this framework's scan-secrets/scan-injection hooks. `claude plugin install security-guidance@claude-plugins-official` | core |
| `pr-review-toolkit` | Plugin: Specialized PR-review agents that align with /deep-review. `claude plugin install pr-review-toolkit@claude-plugins-official` | core |
| `skill-creator` | Plugin: Anthropic's skill authoring and eval tooling (create, test, benchmark skills). For maintaining skills, not for building products; previously vendored in src/skills without a LICENSE. `claude plugin install skill-creator@claude-plugins-official` | core |
| `php-lsp` | Plugin: Intelephense language server — Claude sees PHP type errors and missing imports automatically after each edit, no manual compile. `claude plugin install php-lsp@claude-plugins-official` | the laravel add-on |
| `typescript-lsp` | Plugin: typescript-language-server — automatic post-edit TS diagnostics and precise navigation for the frontend. `claude plugin install typescript-lsp@claude-plugins-official` | the nextjs add-on |

`claude-plugins-official` is Anthropic's marketplace; if `/plugin` does not list it, run `claude plugin marketplace add anthropics/claude-plugins-official`.

## Anything else

A plugin from any marketplace:

```bash
claude plugin marketplace add <owner>/<repo>
claude plugin install <plugin>@<marketplace>
```

A skill folder you have read, copied into the project:

```bash
cp -R <skill-folder> .claude/skills/<name>
```

Any MCP server: `claude mcp add ...`, see [MCP-SERVERS.md](MCP-SERVERS.md).

Third-party code runs with your privileges. Read it, and check the license, before you install it.

Rare topics: [team marketplace](https://github.com/stasmarkov/sdd-kit/blob/v4.10.0/docs/reference/team-marketplace.md), [mixing plugin and file-copy installs](https://github.com/stasmarkov/sdd-kit/blob/v4.10.0/docs/reference/mixing-install-modes.md).
