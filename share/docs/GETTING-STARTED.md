# Getting started

From zero to a first feature: install the kit, check it works, give Claude your project context, and take one ticket from spec to shipped code.

```bash
npx github:stasmarkov/sdd-kit install --project     # install into this project (or use the plugin below)
claude                                               # start Claude Code in the project root
```

```
/framework-doctor
/sdd PROJ-123
```

This guide uses bare skill names (`/sdd`, `/write-spec`) in both modes; [Namespacing](INSTALLATION.md#namespacing) says when a prefix is needed.

## 0. New to Claude Code?

Skip this section if you already use Claude Code. Claude Code is an AI coding agent that runs in your terminal (there are also IDE extensions and a desktop app). It reads your project, edits files and runs commands, and asks your permission before it acts. SDD Kit adds a process on top: a written spec that a human approves, fixed pipelines with quality gates, and hooks that block risky actions.

Install it with the line for your system ([official setup page](https://code.claude.com/docs/en/setup) for other options):

```bash
curl -fsSL https://claude.ai/install.sh | bash      # macOS, Linux, WSL
irm https://claude.ai/install.ps1 | iex             # Windows PowerShell
brew install --cask claude-code                     # Homebrew
winget install Anthropic.ClaudeCode                 # WinGet
```

Open a new terminal, check it with `claude --version`, start it with `claude` and sign in. The kit's background workflows run on paid plans and API access; on a Pro plan, turn on **Dynamic workflows** in `/config` before your first `/sdd`.

| To | Do this |
|----|---------|
| Work on a project | `cd` into the project root and run `claude` |
| Answer a permission prompt | Allow once, allow for the session, or decline and say what to do instead |
| Stop and redirect | Press `Esc`; the work done so far is kept |
| Change how much it may do | `Shift+Tab` cycles the permission modes (ask, accept edits, plan) |
| Find commands, start fresh | Type `/` to list commands and skills; `/clear` empties the conversation (files and specs stay) |

The [quickstart](https://code.claude.com/docs/en/quickstart) and [interactive mode](https://code.claude.com/docs/en/interactive-mode) pages cover the rest.

## 1. Before you start

Install the kit, either as a plugin (from inside Claude Code):

```
/plugin marketplace add stasmarkov/sdd-kit
/plugin install sdd-kit@sdd-kit   # the stack-neutral core; add your stack's add-on next
```

or copied into your project's `.claude/` without cloning (from your project root):

```bash
npx github:stasmarkov/sdd-kit install --project
```

npx needs npm 11 or 12 (Node 22 ships npm 10: run `npm i -g npm@11`). On npm 12 add `--allow-git=root` after `npx`. The file-copy install also needs bash, git, jq and Node.js 22 or later (the installer stops without jq; see [Prerequisites](INSTALLATION.md#prerequisites)).

The core is stack-agnostic: stack add-ons supply detection, gates and specialists, and a new stack is one manifest (`/new-stack`). Add-ons, presets, scopes and modes are in [INSTALLATION.md](INSTALLATION.md#plugin-mode); a step-by-step path for a team is on the [Adopt page](https://stasmarkov.github.io/sdd-kit/adopt.html).

Then start Claude Code in your project root (`claude`); the health check is the first of the [three first-run commands](#first-success) below.

## 2. Give Claude your project context

Run `/sdd-init` once to write `.claude/sdd-kit.json` (it asks three questions: repos, commit style and cost profile); [Configure and tune](CONFIGURE.md) lists every key.

Claude only knows what the code shows and what you tell it. Three files carry that context. A file-copy `--project` install creates them and never overwrites files that already exist; a `--user` install and plugin mode create none of them, so fetch the templates once from the project root (skip any file you already have):

```bash
base=https://raw.githubusercontent.com/stasmarkov/sdd-kit/v4.10.0/share
curl -fsSL "$base/CLAUDE.template.md" -o CLAUDE.md
curl -fsSL "$base/templates/AGENTS.template.md" -o AGENTS.md
mkdir -p .claude/rules
curl -fsSL "$base/templates/rules/tests.md" -o .claude/rules/tests.md
```

A stack add-on ships its own rules, which plugin mode does not load; copy the ones you want from
`https://raw.githubusercontent.com/stasmarkov/sdd-kit/v4.10.0/plugins/sdd-kit-<add-on>/rules/<file>.md`
into `.claude/rules/`. A file-copy `--project` install copies them for you. Put each fact in one file, replace every `<placeholder>` and delete sections you have nothing real for.

| File | What it is for | Fill in first |
|------|----------------|---------------|
| `CLAUDE.md` | Loaded every session; keep it under 200 lines; imports `@AGENTS.md` | One-paragraph product summary, invariants (`INV-01`...) |
| `AGENTS.md` | Stack, exact commands, red lines, architecture, code standards | The test, lint and build commands; things that must never happen |
| `.claude/rules/*.md` | Area conventions; each has a `paths:` glob and loads only when Claude touches matching files | Delete rules that don't apply; adjust the globs |

### First success

With the context files in place, prove the kit works on your code with three commands. Each shows what a good result looks like; your output will differ.

1. `/framework-doctor` checks the install ([what it checks](INSTALLATION.md#verifying-an-install)). Expected: no `[FAIL]` line. It prints only warnings and failures; `--verbose` also shows the passes, and `--fix` only sets script permissions and creates missing directories. Fix any FAIL before you go on; messages and fixes are in [TROUBLESHOOTING.md](TROUBLESHOOTING.md).

   Example output:

   ```
   Framework Health Check (project, v<version>)
   [WARN] Golden Triangle: docs/context/ not found
   Result: 9 passed, 1 warning, 0 failures
   ```

2. `/investigate "how does <module> check access?"` researches a question in your code (and the framework docs) before you change anything. Expected: a short report whose findings each cite their source as `file:line`, ending with a recommendation, implementation steps and a testing strategy.

   Example output:

   ```
   Investigation: access checks in orders
   Research Findings:
     1. The controller authorizes before the service runs (src/OrderController:42)
     2. The rules live in one policy (src/OrderPolicy:18)
   Recommendation: add the new rule to OrderPolicy, not the controller
   ```

3. `/lint --check` runs your stack's format, lint and type-check gates without fixing anything (tests run through `/run-tests`; the build gate runs in the workflows' Gates phase). Expected: one line per gate, each PASS, WARN, FAIL, SKIP or `not run (<reason>)`.

   Example output:

   ```
   [PASS] Format           0 violations
   [WARN] Lint             3 warnings, 0 errors
   [----] Types            not run (<tool> not installed)
   ```

### The Golden Triangle

Three short documents give Claude your business context, and `CLAUDE.md` tells Claude to read them before non-trivial work (list their paths under its *Always load* section): `docs/context/business-rules.md` (what the system must enforce), `docs/context/architecture.md` (layers, modules, boundaries) and `docs/api/api-contracts.md` (the request and response shapes the frontend relies on). For an existing codebase, generate them from the code:

```
/write-docs --type=all
```

Every rule and contract it writes cites `file:line`. Read the business rules before you rely on them: the code shows what the system does, not what it should do. Rules that already exist in a wiki, a PDF or a ticket: `/write-docs --import <file|url>`. Keep each document to one to three pages.

With no code yet, start with `/product-brief` instead: it writes a brief and a backlog of vertical slices, and `/sdd` routes the first slice to the new-app route.

## 3. Your first ticket with /sdd

`/sdd` is the front door for all spec-driven work. Give it a ticket key or a plain description:

```
/sdd PROJ-123
```

![The sdd command routes a ticket to the feature route, writes the spec, asks for approval and launches the ship-feature workflow.](img/term-2-feature.svg)

1. **Classify and confirm.** `/sdd` pulls the ticket text from Jira or Linear when a tracker MCP server or CLI is available, otherwise it asks you to paste it. It proposes a route with a one-line reason (trivial, bug, decision, feature, shipped code, new app or security audit). Nothing launches until you confirm.
2. **Inputs up front.** Background workflows can't stop to ask questions, so `/sdd` asks two to four now: repo paths, the dev URL for browser checks, and anything route-specific.
3. **Spec.** For a feature, `/sdd` runs `/write-spec`, which sizes the work, investigates the code, asks clarifying questions and writes `.ai/specs/spec-PROJ-123-refund-guard/` with `spec-lite.md` and `tasks.md`. Work sized XS gets no spec and goes to `/simple-task`.
4. **Review `spec-lite.md`.** This step matters most. Check **Must NOT change** (each item gets a guard test), the **Acceptance criteria** (each maps to a test or manual step in `tasks.md`), the **Boundaries**, and the **Open questions**: a spec with unchecked questions can't be approved. The format is in [specification-system.md](https://github.com/stasmarkov/sdd-kit/blob/v4.10.0/docs/reference/specification-system.md).
5. **Approve.** Choose *Approve and build*, *Approve only* (build later with `/execute-task`), *Request changes* or *Stop here (draft)*. Approval writes `status: approved` into the spec.
6. **Build in the background.** *Approve and build* launches the `ship-feature` workflow: tests first, quality gates, a check of the code against the spec, browser checks, an adversarial review, fixes for confirmed findings, an acceptance walk of the scenario, a docs update and the report. The run never commits; you do. Claude Code asks you to allow each workflow run.
7. **Read the report** (saved under `.ai/reports/`). It ends with one of:

- **SHIP**: every task built, gates green, no gap left after converge, no critical or major finding left, acceptance re-walked.
- **FIX-FIRST**: something to fix first: confirmed findings, listed by file and line, or another check in the report's Assurance table that did not pass (a partial build, an unavailable check such as a gate or phase that returned nothing, an acceptance trace that did not resolve); follow its `Next` line.
- **BLOCKED**: an untrusted stack manifest. Approve it with `/stack-trust`, then relaunch.

It also writes a manual test plan to `manual-test.md` in the spec folder. Run it before you merge. The full verdict rules are in [USAGE-EXAMPLES, scenario 1](USAGE-EXAMPLES.md#1-feature-from-a-ticket).

> **While a workflow runs**: keep the Claude Code session open, because the run lives in it. `/workflows` shows its progress. If the run stops (a usage limit, a closed terminal, the agent cap), relaunch it with the call the report prints, or reopen the session with `claude --resume` first. Details: [When a run stops](USAGE-EXAMPLES.md#when-a-run-stops).

A bug takes a shorter path. `/sdd "Refund button returns 500 for top-up orders"` proposes the bug route and launches `fix-bug`: reproduce, find the root cause, write a failing regression test, apply a minimal fix, run the gates, review the fix for correctness and security, then re-walk the original report to confirm it is resolved. No spec is written. Guard tests for the behaviour that must not change stay green. The run commits only the failing regression test and its guard tests, as a checkpoint on a work branch; you review and commit the fix. It ends `FIXED` when every check passes, `NEEDS-INFO` when it cannot reproduce the bug or confirm its root cause, and `NOT-RESOLVED` when a check fails or could not run (a critical or major review finding still confirmed or unverified after the one fix round is a failure). It saves its report to `.ai/reports/fix-<ticket or slug>-<timestamp>.md`. Workflow phases and `Workflow()` arguments are in [USAGE-EXAMPLES.md](USAGE-EXAMPLES.md).

![The sdd command routes a bug to fix-bug, which reproduces, fixes and verifies it, ending in FIXED and a report path.](img/term-3-bug.svg)

![The bug pipeline reproduces the failure, finds the root cause, writes a failing test, fixes it, runs the gates, reviews the fix and walks the original report, then you commit the fix.](img/fig-5-bug-pipeline.svg)

To watch each task land instead, plan with `/write-spec` and build with `/execute-task`: [USAGE-EXAMPLES, scenario 7](USAGE-EXAMPLES.md#7-plan-interactively-build-task-by-task).

## 3a. First session on Codex or Cursor

Codex and Cursor are unverified previews. Install for them as described in [INSTALLATION.md](INSTALLATION.md#other-hosts-preview), then run `$framework-doctor` and `$sdd PROJ-123` on Codex (approve the kit's hooks in `/hooks` once), or `/framework-doctor` and `/sdd PROJ-123` on Cursor.

## 4. After /sdd: continue, check, finish

Progress is saved to disk, so a new session or a context reset loses nothing.

| Command | When |
|---------|------|
| `/execute-task --spec=<id> --continue` | Resume an approved spec task by task after `/clear` or a new day |
| `/investigate "<question>"` | Get a sourced answer and a recommendation before you decide |
| `/progress` | Where was I across all specs, and the next task; `--health` adds a project health snapshot |
| `/spec-board` | Board of every spec by status (`--out /tmp/spec-board.html` writes a shareable snapshot) |
| `/run-tests`, `/deep-review` | Run the test gate (`--frontend` runs the frontend tests, `--e2e` the browser journeys); get a blocking review verdict before merge |
| `/open-pr --spec=<id> --report=.ai/reports/<report>.md` | Open spec-traced PRs from a workflow report, backend first and cross-linked |
| `/learn "<finding>"` | Turn a review finding or CI failure into a durable guard |

Artifacts land in `.ai/specs/<spec-folder>/` (specs), `.ai/reports/` (workflow reports), `.ai/session/` (resume state), `.ai/verification/` (gate reports) and `docs/context/` (the Golden Triangle). Durable facts every session must know belong in `CLAUDE.md`, `AGENTS.md` or a rule; `/memory` shows which of them the session loaded.

Next: the [docs site](https://stasmarkov.github.io/sdd-kit/) has the same material with search; run `npx github:stasmarkov/sdd-kit guide` to serve it locally (from a clone of `stasmarkov/sdd-kit`: `node cli/sdd-kit.mjs guide`). The [Hireboard worked example](https://github.com/stasmarkov/sdd-kit/blob/v4.10.0/docs/examples/job-board/README.md) shows the main routes on one project, and [USAGE-EXAMPLES.md](USAGE-EXAMPLES.md) has real scenarios.

Rare topics: [Multi-repo](https://github.com/stasmarkov/sdd-kit/blob/v4.10.0/docs/reference/multi-repo.md), [Plugin mode versus file copy](https://github.com/stasmarkov/sdd-kit/blob/v4.10.0/docs/reference/plugin-mode.md), [Models and cost](https://github.com/stasmarkov/sdd-kit/blob/v4.10.0/docs/reference/effort-guidelines.md).
