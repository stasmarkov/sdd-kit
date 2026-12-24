# Changelog

All notable changes to SDD Kit (released as the Claude Laravel + Next.js Development Framework before 2.0).

Format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).
Versioning follows [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [4.11.0] - 2026-12-24

Cheaper and more reliable runs: `ship-feature` checks each finding once, runs tests and linters from a script, looks only at the repositories a task touches and walks through the browser once. The saving is estimated at about a quarter of a run's tokens; it has not been measured yet.

### Fixed

- **Tasks go to the right repository.** In a project with several repos, a task goes to the repo its label names: the stack, the role (`backend`, `frontend`), or the path or folder. Before, a label such as `(frontend)` could fall back to the backend repo and its agent. When a label fits no repo, or more than one, `ship-feature` stops before it changes anything and says how to fix the label. `fix-bug` takes the repo its root cause names and stops when it names none.
- **The final checks have agents in reserve.** `ship-feature` keeps a quarter of the agent cap, at most 20, for the gate script, Acceptance, the test-integrity check, the second review, Docs and the test plan. Re-checks can no longer use them up.
- **The visual check runs for every stack.** `ship-feature` knew only `tsx`, `jsx`, `html`, `css`, `scss` and `less`, so a change to a Blade or Twig template, a Vue page or a SwiftUI screen was skipped with "no UI files changed". Each stack now names its own UI files in the new `uiPaths` field of its manifest; a stack without the field uses a broad fallback list, and test files never count. A UI file that only a Fix round changed is looked at too, and so are pages that a backend repo serves itself.
- **Empty repositories do not take part.** A repo folder without files gets no gate, check, warning or walk unless a task starts it, and is named once as skipped. Notes from Detect other than the uncommitted-repo warning are listed and no longer block SHIP.

### Changed

- **One check per finding.** `ship-feature`, `fix-bug` and `greenfield-build` check each review finding with one agent instead of two votes and a tie-break. After a fix only critical and major findings are checked again; a fixed minor one counts as fixed when the gates are green, and the report marks it as not re-checked.
- **Proof with each serious finding.** A critical or major finding must state its trigger, the wrong result and why no guard stops it. Without one of these it counts as minor, and the report lists it with its first severity.
- **Tests and linters run from a script.** In `ship-feature` on Claude Code one light agent starts the new `scripts/run-gates.mjs`, which runs the planned gates of every repo and writes their output to `.ai/logs/gates/`. A gate agent starts only for a repo with a gate that did not pass, when the script result cannot be used, or for a stack with a build-gate guard (Next.js). Codex and Cursor keep one gate agent per repo.
- **Only touched repositories are checked.** Gates, the test-integrity check and contract-sync run only for repos that a task goes to or in which the run changed a file.
- **One browser walk, at the end.** `ship-feature` has no separate visual walk any more. The Acceptance walk, after the fixes, also does the visual checks when UI files changed, once per touched frontend. A critical or major visual fault ends the run FIX-FIRST with a task for it.
- **The look is compared with a reference.** The walk compares each changed page with the design the task names, otherwise with a picture of the same page from before the build. A difference the task did not ask for is a finding. One light agent takes the pictures before the build, only when a task changes the look and has no design, and saves them to `.ai/logs/visual/`. The Assurance table and the report name every page that had no reference.
- **Code-writing agents report what they did not check.** The Laravel, Next.js, Drupal, iOS and React Native agents, and the agent `/new-stack` scaffolds, now list every change and anything important that failed, was assumed or was not read or tested.
- **`adversarial-reviewer` states its review rules in plain language** instead of capitalized MUST and MUST NOT lists.
- **Model ID examples** in the docs and workflow comments use the current Opus and Sonnet IDs. Workflows still run on the `opus` and `sonnet` aliases.

## [4.10.0] - 2026-12-23

Isolated copies of a DDEV project, so an urgent fix can run beside work that is already going on.

### Added

- **`/ddev-worktree` skill** (`sdd-kit-devenv`). `/ddev-worktree <name>` makes a separate copy of a DDEV project (a git worktree with its own DDEV project, address and database) for urgent work while another session is busy; it also lists and removes copies and finds leftovers. It previews before it makes or deletes anything. Needs git 2.31+, DDEV 1.25.4+, Python 3.9+ and Docker.

## [4.9.0] - 2026-12-22

A React Native add-on: SDD Kit can now plan, build and check Expo apps.

### Added

- **`sdd-kit-react-native` add-on** (`--stack=react-native`, or `/plugin install sdd-kit-react-native@sdd-kit`). It holds the `react-native-dev` agent, the `react-native` skill (folders, Expo Router, API client, phone-function wrappers with web versions, offline data, and `references/` for the scaffold and the tests), a PostToolUse hook that runs ESLint on each edited file of an Expo repo (found by walking up to the nearest `package.json`, so it also works from a workspace folder), and the `react-native` stack manifest. Its gates are ESLint, `tsc --noEmit`, Jest, `expo export --platform all` and `npm audit --audit-level=critical`. Detect picks it for a repo with `expo` and `react-native` in its dependencies and never for one with `next`. Browser checks run against the Expo web preview at 390 px; calls, calendar and notifications are listed for a check on a real phone. Tested with Expo SDK 58 and React Native 0.88.

### Fixed

- **Protected-branch globs match the same branches everywhere.** Under a UTF-8 locale, bash ranges such as `[a-z]` in `SDD_KIT_PROTECTED_BRANCHES` or `protectedBranches` also matched capital letters, so `block-dangerous.sh` blocked force pushes to `hotFix/a` for `hot[a-z]ix/*` while the workflows treated it as unprotected. The hook now matches by byte value, like the workflows.

## [4.8.0] - 2026-12-14

One settings file and a one-command setup: `.claude/sdd-kit.json` holds the repos, cost profile, commit style and other project settings, and `/sdd-init` writes it. Every plugin now requires Claude Code 2.1.305 or later.

### Added

- **Project settings file.** `.claude/sdd-kit.json` is validated by the new `scripts/sdd-kit-settings.mjs` against `src/settings/sdd-kit.schema.json`: an unknown key or a wrong type is reported once and the next source applies, secret-like keys are rejected, and a custom commit regex over 200 characters or failing to compile is ignored.
- **Workflows read the settings file.** ship-feature takes `profile`, `maxAgents` and `repos` from `.claude/sdd-kit.json` when the run argument is absent, `browser: "off"` records the Visual, Acceptance and Reproduce browser steps as `not run (browser off in .claude/sdd-kit.json)`, and the Report names the source of each setting. Detect returns the file in its existing reply, so no agent call is added.
- **The other workflows read it too.** fix-bug, create-spec, greenfield-build, qa-and-docs, security-audit and tech-research apply a file `maxAgents` and `repos` when no argument is given, and name the source of each setting in their report.
- **Fallback gate for stacks with no declared gates.** A repo whose stack declares no gates and reports none from a gate template runs `./verify.sh` when the repo root holds an executable one, else `make test` when its Makefile has a `test` target, as a test-kind gate. Stacks with declared gates are unchanged. For a stack on the generic debug-pattern list the debug scan reports matches as a warning instead of failing the gate; a stack with its own `debugPatterns` keeps a failing scan.
- **Next.js test-first hook reads the settings.** `nextjs-test-first.sh` honours `SDD_KIT_TEST_FIRST` and `testFirst` in `.claude/sdd-kit.json` (`strict`, `new`, `warn`), like the Laravel and Drupal hooks; with neither set it keeps denying a component edit that has no test.
- **`/sdd-init` skill.** `/sdd-init` asks three questions and writes `.claude/sdd-kit.json`, and for a workspace the workspace `CLAUDE.md`; it never overwrites a file silently.
- **Plugin manifests declare `engines`.** Every plugin manifest, and the one `/new-stack` scaffolds, carries `engines: { "claude-code": ">=2.1.305" }`.
- **Safety hooks fail closed.** `block-dangerous.sh` and `check-commit-msg.sh` carry `onFailure: "block"` in `hooks/hooks.json` and the settings template, so a missing `jq` or `node` blocks the call instead of letting it through.

## [4.7.0] - 2026-12-11

Cheaper workflow runs with real token reporting, current MCP servers, and fixes for runs that stopped on their own guard step. A size-S quick run measured 28 agents and 6.6M tokens, against 64 agents and 25.7M tokens before.

### Changed behaviour

- **Token cost per phase.** ship-feature, fix-bug and greenfield-build reports fill the Cost table with new input, cache read and output tokens per phase, computed by the new `scripts/workflow-cost.mjs` from the run's transcript folder (`tokens: n/a` plus the command when the folder is not found), and gate agents write each gate's full output to a log under `.ai/logs/gates/` and return only the failing names and the last 40 lines.
- **Smaller runs.** Build runs only the test files a task wrote or changed; Gates runs the full suite once. The Laravel and Next.js builder agents set `autoCompactWindow`. Review fan-out prompts keep their shared context first so they can share a cached prefix. Quick profile on an XS or S spec reviews correctness and security only, skips the second review and defaults the agent cap to 30. `/deep-review` and `/grade` run with `context: fork`, so they no longer re-read your conversation.
- **Guard step and resume.** ship-feature records file hashes at its base, so files that were dirty or untracked before the run no longer count as the guard step's changes; a guard failure's resume line adds `attempt`, which re-records the base and re-checks the current tree.

### Fixed

- **Finding tasks use the spec task format.** ship-feature appends each finding task to `tasks.md` as the task line, an indented `Covers: <finding id>` line, and a `- [ ] <n>.1 **Verify**: <file>:<line> no longer shows the finding and the gates pass` subitem, so the appended tasks pass spec lint and read like the tasks `/write-spec` produces.
- **MCP catalogs.** `datadog`, `sentry` and `vercel` are remote HTTP servers with OAuth sign-in, `slack` is removed from the production catalog, `obsidian` and `serena` use their current launch commands, and the Playwright MCP pin is `0.0.86`; `tools/test/mcp-packages.test.mjs` checks that every npm package a catalog launches exists.
- **DDEV MCP entry removed.** The `ddev` MCP server (`ddev-mcp`) is no longer offered: its `--single-project` flag belongs to a different package than the one `npm install -g ddev-mcp` installs. The devenv add-on ships no MCP catalog, and the `ddev` skill drops its MCP section and `references/mcp-server.md`. The old docs installed a package from a different publisher than the one they described: if you followed them, run `npm uninstall -g ddev-mcp` and delete the `ddev` entry from your project `.mcp.json`, because the installer never rewrites existing entries.

## [4.6.0] - 2026-11-29

The interactive guide is retired: the VitePress docs site is the whole site, from the root page down, and every old link still lands on the right page.

### Changed behaviour

- **VitePress home at the site root.** `https://stasmarkov.github.io/sdd-kit/` opens the docs home (hero, feature cards, How it works) instead of the hand-built guide. `docs-home.html` and `reference/index.html` forward to the root.
- **Adopt page on the docs site.** `adopt.html` keeps its URL and is now a regular docs page built from `docs/adoption/launch-recipe.md`, with sidebar, outline and search. A link from the recipe to a source-only file fails the build.
- **Example spec board page.** `examples/spec-board.html` embeds the Hireboard board and follows the site's light and dark theme; `example-board.html` still opens on its own.
- **Add tools folded into the docs.** The kit-reviewed skills and plugins, the "Anything else" how-to and an enable command per optional MCP server now live in `SKILLS-AND-PLUGINS.md` and `MCP-SERVERS.md`, checked against the manifests by a drift test (missing entries, missing commands, literal secrets).
- **Old links keep working.** Old guide hashes on the root (`#install`, `#example/04`, `#skill/<name>`, `#help`, and the rest) forward to their new pages; the `field-guide.html`, `flow-map.html` and `terminal.html` stubs keep their hash maps; unknown or hostile hashes stay on the home page.
- **`guide` command.** `npx github:stasmarkov/sdd-kit guide` describes and opens the docs site; `guide board` opens the example board.

### Removed

- The guide page and its scripts and data (`index.html`, `guide.js`, `guide-data.js`, `host-data.js`, `adopt.html`, `adopt.js`, `adopt-data.js`, `third-party-data.js`, `catalog.js`, `example-data.js`), the generators `gen-guide-adopt.mjs` and `gen-guide-third-party.mjs`, and verify Checks 5c2, 5c3 and 5d. The published `.js` and `.css` paths hold one-line placeholders, so every published path still resolves.

## [4.5.0] - 2026-11-27

A new docs site: VitePress with sidebar, search and dark mode, essential-first pages (Install, Configure, Skills and plugins, MCP servers, Troubleshooting), rare topics in Advanced, blueprint figures and animated terminal recordings, and every page reviewed against the code.

### Changed behaviour

- **Docs site on VitePress.** The distribution repo's `docs/` is now built from the `site/` package (VitePress, pinned to an exact 1.x release) with a top navigation, a sidebar, local search and a per-page outline, on the same Pages URL. The interactive guide pages (guide, Adopt, Add tools, the Hireboard board) are served unchanged and linked from the navigation, every previously published `.html` path still resolves (moved pages get a meta-refresh stub), and a dead internal link fails the build. `npx github:stasmarkov/sdd-kit guide` now serves the built site from a local static server on `127.0.0.1` (from a source checkout: `site/.vitepress/dist`), or opens the Pages URL when no built site is present, instead of opening files over `file://`.
- **Essential-first docs.** `INSTALLATION.md` is cut to installing, one scopes table (user, project, local; plugin and file copy) and upgrading to the current major; rare topics moved to Advanced pages and the old sections keep a one-line stub so their anchors resolve.

### Added

- **Essential guides.** `src/docs/` gains `CONFIGURE.md` (settings files, hooks, agent cap and effort, permissions, unattended runs and auto mode, stack trust, CI logs), `SKILLS-AND-PLUGINS.md` (pinned third-party skills and plugins), `MCP-SERVERS.md` (the MCP home: default and optional servers, the add-on ones included) and `TROUBLESHOOTING.md` (messages and fixes). File-copy installs copy them into `.claude/docs/`.
- **Docs figures.** `src/docs/img/` holds six hand-written SVG blueprint figures (routing, the feature pipeline, install scopes, MCP servers, the bug pipeline and multi-repo) and four terminal recordings (install, a feature, a bug, upgrade), placed on their pages with alt text; file-copy installs copy them into `.claude/docs/img/`. On the site each image carries its size, so the page does not shift while it loads, and loads lazily.
- **Image style rules.** `AGENTS.md` docs rules and an addendum to ADR-0006 name the blueprint-figure and terminal-recording styles, their home `src/docs/img/`, and when a new image is warranted.
- **Advanced pages.** `docs/advanced/` holds building from source and what the installer does, mixing plugin and file-copy installs, and upgrading from 1.x and 2.x. The docs home is `docs/docs-home.md`.
- `verify.sh` builds the docs site once (Check 5c4) and lays it over one dist tree that `check-dist.sh` validates; `build.sh` and the tests reuse that build. Without `site/node_modules` it prints a skip line, and the release (`SDD_KIT_REQUIRE_SITE=1`) fails instead.
- `check-dist.sh` names the published `.html` pages it could not check in a tree built without the docs site, in one skip line; with the new `--require-site`, which the release passes, each one fails.

### Fixed

- `sdd-kit guide` rejects request paths with a NUL byte instead of crashing, refuses paths that leave the served folder, and sends `nosniff` with every file.
- `install.sh --help` says that stack detection also looks one level down when the project root matches nothing, as the installer does.
- **Docs review of every published page.** One fresh-context reviewer per page group (start, guides, reference, advanced, the worked example) checked every command, path and behaviour claim against the code. Among the fixes: a file-copy upgrade backs up and replaces kit files you edited (the docs said it kept them) and now starts by updating your clone; the `--project` examples call the installer by its clone path, since `--project` installs into the current directory; fix-bug can also end `NEEDS-INFO`, and its checkpoint commit holds the failing test and the guard tests; the SHIP and FIX-FIRST rules list every check; the plugin-mode order in which workflows resolve agent names; `git ls-remote` with `^{}` for the signed release tags; and the hook switches, MCP fallback and stack-trust read rules. `MCP-SERVERS.md` gains Default servers and Optional servers headings, which fixes a dead link from `INSTALLATION.md`.
- `verify.sh` Check 18 also checks the Playwright pin that `MCP-SERVERS.md` and `INSTALLATION.md` show in copy-paste commands, so a pin bump cannot leave the docs behind.
- Docs corrections from a fresh review of the essential pages: `claude plugin update` takes the plugin name, plugin uninstall ends with `claude plugin prune`, `--user` installs print the MCP commands instead of writing `.mcp.json`, the Flags table lists `--host`, and the minimal install's omissions and the depth skills are listed correctly.

## [4.4.1] - 2026-11-26

Laravel brownfield test-first modes, the DDEV laravel-boost form, and docs for unattended runs and auto mode.

### Changed behaviour

- **Laravel test-first hook: brownfield default.** `SDD_KIT_TEST_FIRST` now applies to the Laravel add-on as it does to Drupal: `new` (default) denies creating a guarded file without a test and only warns on edits of existing untested files; `strict` keeps the old deny-everything behaviour; `warn` never denies. `CLAUDE_SKIP_TEST_FIRST=1` still bypasses the hook.

### Added

- The `laravel-boost` catalog entry shows the DDEV form (`ddev artisan boost:mcp`) for projects whose app runs in DDEV.

- INSTALLATION explains unattended runs (`permissions.denyInsteadOfPrompting`) and the auto mode rule that every `autoMode` array keeps `"$defaults"`; the launch recipe points there.

## [4.4.0] - 2026-11-22

Drupal pilot week-1 fixes, workflow cost and safety limits, and skill, agent and onboarding quality.

**Upgrade notes:**
- A run whose host session loses its login, access or credits now ends with the verdict `ABORTED`, lists the unbuilt tasks in `notRun` and names the fix, instead of marking every task failed.
- Workflows stop calling agents at a per-run cap (`maxAgents`, default 120, 60 with the quick profile); a capped run reports the `agent-cap` check in its Assurance table and returns a `relaunch` to resume it with a higher cap.
- The root `settings.json` with Laravel and Next.js permissions is removed; INSTALLATION shows the stack-neutral deny rules to copy instead.
- Drupal: `composer audit` and a Twig CS Fixer gate join the gates; an abandoned Composer package fails the audit unless the project relaxes it in `composer.json`.

### Changed

- The trust-store guard counts inline-code flags (`-c`, `-e`, `-p`, bundled as in `-pe`, `--eval`, `--print`) only next to an interpreter (`node`, `python3.12`, `bash` and similar), so `jq -c` on the store is a read, and it blocks `sort -o`, `uniq` with an output file and `rg --pre` on the store.
- fix-bug checks the branch its checkpoint commit landed on: a commit on a protected branch (built-in or `SDD_KIT_PROTECTED_BRANCHES`) fails the checkpoint. With `SDD_KIT_COMMIT_STYLE=ticket` and no ticket key the checkpoint is not committed and the run names the fix (`args.ticket`, or `SDD_KIT_COMMIT_STYLE=either`).
- A fix-bug run stopped by the agent cap before Reproduce or RootCause finishes ends NOT-RESOLVED with a same-run relaunch instead of NEEDS-INFO.
- `SDD_KIT_PROTECTED_BRANCHES` globs with bracket expressions (`release-[0-9]*`) match the same branches in the workflows as in `block-dangerous.sh`.
- Reviewers never quote a secret value in a finding excerpt, and excerpts in the workflow result are cut to 2000 characters, as in the verifier prompt.
- A host error phrase that an agent repeats from its own prompt (a ticket quoting "Please run /login") no longer aborts the run. An abort after Close keeps the checks that ran and says to set the spec status back by hand; an aborted fix-bug run keeps its result keys and returns `next` as a list.
- `/sdd` leaves out the worktree option for a repo already on the target branch. The stale-session line stays silent when the loaded plugin is one of the installed records.
- `package.json` declares Node.js 22 or later, matching the Prerequisites; the README and the guide's Codex and Cursor notes say the same.
- `/framework-doctor`'s file-copy hint for a detected stack is `install.sh --stack=<add-on>` (the plugin name without `sdd-kit-`), so a stack provided by another add-on's plugin no longer gets an install flag that install.sh refuses.
- `/new-stack` writes `last_verified` and `next_review` as UTC dates, and `next_review` stays in its month (Nov 30 gives Feb 28).
- The Drupal adoption docs explain that a committed `.ddev/config.yaml` keeps the DDEV wrapper on for every developer: those not on DDEV need a personal overlay with a lower `order` than the shared CI overlay, their own `execWrapper` and a copy of its gates.
- `/grade` ships its rubrics inside the skill (`assets/rubric-<domain>.md`) and adds a `docs` domain and a `--rubric=<path>` override; it is explicit-only. `outcomes-grader` drops its memory and preloaded skills, gets `maxTurns: 30`, and takes either a rubric file or caller criteria plus an output schema. The API rubric no longer names a framework. `/incident` reads its postmortem and runbook templates from its own `assets/`.
- Stack manifests take an optional `explore` list of {what, where} rows (at most 15); laravel, nextjs and drupal declare it, and the Investigate, Research, RootCause, Index, Criteria and codebase-fit prompts append the rows of the repo's stack. Those prompts and the shared security review lens use stack-neutral wording (unvalidated field binding instead of mass assignment), and the Drupal recipe lists Views and blocks.
- `test-writer` is rewritten around RED, Reproduce, Regression and E2E, in test-first order.
- Agent frontmatter hygiene: `python3 tools/gen-indexes.py` fails an agent with no valid `effort` or no `Use when`, `Use for`, `Use after`, `Use before` or `Use PROACTIVELY when` clause in its description. Agents that failed gain the clause and an effort, `requirements-analyst` loses Write and Edit, `security-auditor` is narrowed to explicit security reviews and changes to authentication, access rules, uploads or secrets, and `/incident` is explicit-only and tails 100 log lines instead of following the log.
- Workflows stop on a host error: `runAgent()` recognises authentication, access and usage-limit errors, runs no further agent, logs one Fix line, and ship-feature and fix-bug end ABORTED instead of reporting a verdict.
- Drupal manifest: a Twig CS Fixer lint gate after PHPStan and a top-level `audit` list that `/security-scan` runs through the gate plan's exec wrapper.
- The security-auditor agent is stack-neutral and applies its money checks only when the code handles money.
- A SessionStart line tells you to restart Claude Code when the loaded SDD Kit version differs from the installed one.
- The token-budget hook is Bash-only: it blocks `find` from the filesystem root with the same pattern and prints the reason on stderr. The prompt preflight emits `hookSpecificOutput` and names the spec folders of up to three ticket keys in your prompt; the status line falls back to the numbered top-level tasks of `tasks.md` when no state file exists; the root `settings.json` is removed.
- The trust-store guard allows read-only greps that name the store (`grep -c`, `uniq -c`) and still blocks writes; the Laravel test-first hook finds flat tests such as `tests/Feature/ModerationServiceTest.php` and prints its block reason on stderr.
- Version-sensitive skills carry freshness metadata (`last_verified`, `next_review`, `targets`) that `python3 tools/gen-indexes.py` checks and publishes; the `docker` skill moves its Dockerfile examples to `references/dockerfile-examples.md`.
- `/new-stack` scaffolds the conventions skill with freshness metadata (`last_verified`, `next_review` three months later, `targets`), so a new add-on passes `python3 tools/gen-indexes.py`.
- The generated registry carries `KIT_VERSION` from `VERSION`; Detect logs it and the ship-feature report shows it.
- The SubagentStop prompt hook is removed; file-copy upgrades retire it and keep your own hooks.

## [4.3.0] - 2026-11-20

The building workflows now prove their verdicts: every check the verdict depends on is recorded in an assurance ledger, and a check that did not run or did not return blocks SHIP or FIXED. Build agents get the full criteria they are held to, business rules and security are reviewed on the real diff, and docs, the test plan and closing the spec are checked steps.

**Upgrade note:** verdicts only get stricter. A run that used to report SHIP or FIXED although a review, gate, converge or acceptance step did not run now reports FIX-FIRST or NOT-RESOLVED and names the check in the new Assurance table. ship-feature builds only `approved` or `in-progress` specs without unchecked open questions, and an inline run without `{ spec }` stops as a draft when its clarity gate raises a question. New ADRs keep the `NNNN-<slug>.md` names.

### Added

- ship-feature, fix-bug and greenfield-build write the manual test plan through one TestPlan step: to the spec folder's `manual-test.md`, otherwise to `.ai/reports/test-plan-<slug>-<timestamp>.md` (fix-bug's plan moves there), with every step tagged with the id it verifies and the coverage checked in script.
- ship-feature has a separate Close step after TestPlan that sets the spec to `done` and the backlog slice to shipped only for a shippable run, and a docs check: a doc-impact list, owner mapping and a link grader; fix-bug gains a Docs phase.
- A fault-injection suite (`tools/test/workflow-fault-injection.test.mjs`) silences one phase at a time in ship-feature, fix-bug and greenfield-build and asserts that no run ends in SHIP, FIXED or SHIP-SLICE. A Detect call that returned nothing, a missing constitution, handoff, docs, report or close result now record an unavailable entry in the assurance ledger.
- ship-feature writes a Deviations section into spec-lite.md, create-spec turns each missing doc into a task, and fix-bug names its `fix/` branch in script from the ticket key and the bug text, so the agent no longer chooses the slug.
- Workflow assurance ledger: ship-feature, fix-bug and greenfield-build record one entry per check and derive the verdict from it, so a check that did not run can no longer pass. Results gain an `assurance` key and the report an Assurance table.
- greenfield-build checks the scaffold with a separate read-only agent for committed secrets, real environment values, default credentials and debug on by default; confirmed findings go back to the scaffold agent once, and a finding that remains stops the run before the scaffold is put into git.

### Changed

- Docs agents write only Markdown and OpenAPI paths, are graded on the sections they report as changed, and a repair round is merged into the first result; a silent doc owner mapper is recorded as `unavailable`; a `{ spec }` reference that is not a plain folder name or id is rejected before any agent runs; a Traceability row proves a test only when its file was built or changed in the run; fix-bug names a fixed branch for a bug text with no ASCII letters and switches to its fix branch when an earlier run left it.
- tech-research and greenfield-build name a new ADR `<NNNN>-<slug>.md` (the next free number, the doc-hygiene convention) with a slug computed in script and a no-overwrite write that takes the next number on a clash; existing ADRs keep their names. qa-and-docs resolves `{ spec }` with the ship-feature reference rule, from one shared lookup text.
- ship-feature, fix-bug, greenfield-build, qa-and-docs and tech-research return `questions` and `assumptions` and take `args.answers`; a question never stops a run.
- ship-feature builds a `type: bug` or `type: improvement` spec that has Must NOT change items guard-first: guard tests are written and run green on the unchanged code before any task, and a failing guard stops the run with the mismatch. Feature and refactor specs build as before.
- ship-feature fails closed: unavailable reviewers, unverified blocking findings, a budget-stopped Converge and unresolved visual findings hold the verdict at FIX-FIRST; with no `{ spec }` it stops on an unclear draft spec. Its result gains an `unverifiedFindings` key listing the findings no verifier answered for.
- fix-bug runs a second root-cause round and stops with NEEDS-INFO when neither confirms; FIXED needs a red regression test with a valid checkpoint.
- fix-bug and greenfield-build review their diff on correctness and security with the same two-vote verify as ship-feature; a confirmed critical or major finding gives NOT-RESOLVED or keeps greenfield-build from SHIP-SLICE. Their results carry `securityReview`. greenfield-build checks the scaffold for secrets, real environment values, default credentials and debug mode before its commit.
- create-spec turns each rule needing validation into an unchecked open question.
- ship-feature runs its security review on the security-auditor agent with the stack manifest's security skills and a checklist, runs a second security pass when the diff touches a risk area, and returns `securityReview`.
- ship-feature takes the files a run changed from git for tracked repos and points each reviewer at `git diff <base>`.
- ship-feature checks the tests after the E2E step, so test files changed in Acceptance are covered: a test file that existed at the base and was deleted, a modified one no built task names, or an added skip or focus marker from the stack manifest's new `testIntegrity` field (shipped as `testIntegrity.testPaths` and `testIntegrity.skipMarkers`, with the security skills in `security.skills`, not the `tests.*` and `skills.security` names the spec first used) fails the `test-integrity` ledger entry and holds the verdict.
- ship-feature runs one second review of the files changed after Review (Fix rounds, the E2E test) on correctness and security (and tests when a test file changed); the scope is every file that is new or whose content hash differs from Review start, including gate-fix changes; a confirmed critical or major finding fails the `second-review` ledger entry and holds the verdict.
- ship-feature reviews the tests as a fifth dimension: a test that cannot fail, a test that does not exercise the criterion it is named after, an assertion weakened to pass, a missing negative case for an authorization or validation criterion. A finding without a file and an integer line is dropped.

### Fixed

- Workflow review follow-ups: the test-plan coverage check counts a criterion by its leading id and a step only by a tag; the coverage rewrite updates the file the first round wrote; ship-feature and fix-bug grade every doc the Docs entries report, build the doc-impact list from the files changed up to Docs, and fix-bug and greenfield-build write no test plan when nothing was fixed or built.
- The core doc-impact defaults cover configuration and agent instruction files only; the stack manifests (and the `other` fallback) declare where endpoints and schema changes live.
- ship-feature undoes Close when the report cannot be written, reports a guard step that returned nothing or handed back an owner step as unavailable rather than failing, checks from git that the guard step changed no production code, and resolves business rules against the project rules file for every id.
- greenfield-build stops before Scaffold as unavailable when no architecture vote returns, keeps concern questions on a relaunch, and skips the docs grade when acceptance failed; fix-bug skips its gate baseline on a low budget; a gate baseline keeps the command it ran with.

## [4.2.1] - 2026-11-18

Review follow-ups to 4.2.0: the gate-fix report, the push guard and the owner-step handling lose their remaining edge cases.

### Fixed

- **F4**: gates that are unreachable because the manifest is untrusted or declined, or because the stack has no such gate, no longer appear in Environment issues with a meaningless command.
- **F5**: the gate-fix loop records a cause per gate (`causes: [{ gate, cause, ownerAction }]`), so one environment cause no longer marks every failing gate in a repo as stuck.
- **F6**: the subagent push guard blocks `(cd x && git push)`, `$(git push)`, backtick substitution and inline aliases whose value names push. A non-push alias whose later arguments contain the word push stays allowed.
- **F9**: a Build task that reports `completed: false` with notes starting `owner-step:` is an owner step, not a failed task, so a run can reach SHIP. Every Build prompt of ship-feature, fix-bug and greenfield-build now asks for that exact marker, and the results carry an `ownerSteps` list.
- **F13**: the "Run by hand" command comes only from the trusted gate plan, never from an agent report, and backticks in the report table are escaped.
- **F16**: the stuck signature uses the repo, gate name and plan command, not LLM-written details, so the dedup holds across rounds.

### Changed

- **F21**: the test-first hook semantics (`strict`, `new`, `warn`) now live in the Drupal add-on docs; the core hooks README names only the variable.
- **F22**: `NO_VCS_WRITES` is defined once in the runtime template and generated into every workflow.

## [4.2.0] - 2026-11-17

Pilot fixes for a Drupal, DDEV, Jira and Bitbucket team: the adoption docs match the code, subagents stop committing and pushing, and a gate that cannot be fixed stops looping.

### Changed behaviour

- **Drupal test-first hook: brownfield default.** `SDD_KIT_TEST_FIRST` takes `strict`, `new` or `warn`; unset or unknown means `new`, which denies a new guarded class and edits in modules that already have `tests/src`, and only warns on edits in untested modules. `strict` denies exactly what the hook denied before, and `CLAUDE_SKIP_TEST_FIRST=1` still bypasses the hook entirely.
- **Subagents cannot push.** `block-dangerous.sh` blocks `git push` when the PreToolUse payload carries an `agent_id`; the main session pushes after review. Set `SDD_KIT_ALLOW_AGENT_PUSH=1` to allow agent pushes. Force pushes to protected branches stay blocked.
- **Workflows do not commit.** The Build, Gates-fix, Fix and Converge prompts of ship-feature, fix-bug and greenfield-build tell agents not to commit, push, merge, tag or open a PR. fix-bug still commits its regression-test checkpoint on a `fix/` branch.
- **Gate-fix loop stops on failures it cannot fix.** Fix agents return `{ changedFiles, cause, ownerAction }`; a gate whose fix round changes no file or reports an environment or pre-existing cause is not retried, and unreachable gates are no longer treated as fixable. They appear in the report as environment issues with the command to run by hand.

### Added

- **Drupal planted-defects eval** `evals/deep-review-drupal-planted-defects`, and a stack-neutral `adversarial-reviewer` that reads the project's own conventions instead of Laravel ones.
- **Bitbucket SSH hosts** `ssh.bitbucket.org`, `altssh.bitbucket.org` and SSH aliases that resolve to them are treated as `bitbucket.org` by `/open-pr` and `/fix-ci`.
- **spec-lint warning** for an unchecked, unprefixed task whose action is to commit, push, deploy, merge or release (at the start of the title or after "and", "then" or a comma); it suggests `Gate:` or `Manual:`. Titles that only describe these words, such as "push guard", do not warn.
- **Bitbucket marketplace guide** in `docs/team-marketplace.md`, a stack chooser in the README and the guide quickstart, and a paste-ready Drupal `permissions.allow` block with a demo rehearsal step and the "Large workflow" note in the rollout plan and launch recipe.

### Fixed

- The rollout plan, launch recipe and `/sdd` skill match the code: maturity statement, branch and commit behaviour, nested-site detection, `/open-pr --link`, Rovo tool names, and the sandbox advice (optional, and incompatible with DDEV).
- The ddev skill and its database reference use commands that work in the container.
- `/deep-review` passes the reviewer the absolute path of its criteria file, and the adversarial depth now gives the reviewer the spec's acceptance criteria and business rules, while still excluding the implementer's reasoning.
- The rollout plan's first-day checklist includes the **Dynamic workflows** admin check: the organization admin enables Dynamic workflows in Claude Code settings before the demo.

## [4.1.2] - 2026-11-16

The doc-hygiene audit stops flagging example paths, URL routes and well-linked docs as problems.

### Fixed

- **doc-hygiene: paths of a reader's project are not dead citations.** A new convention key `examplePaths` lists the paths docs describe in the reader's project (by default `docs/context/**`, `docs/api/**`, `docs/schemas/**`, `.ai/decisions/**`, `.ai/workflow-runs/**`, `.ai/codex-workflows/**`); a citation under one counts only when that folder exists in the repo. Citations of generated folders are not checked, and a new key `historical` (by default `docs/adr/**`, `docs/postmortems/**`, `**/CHANGELOG.md`, `**/_archive/**`) names docs whose paths and commands record the past, so they get no dead-citation or command evidence.
- **doc-hygiene: URL routes are not unknown commands.** The audit takes `/name` as a command only in a code span or fenced line that starts with it, or between spaces in prose; a token after an HTTP method, before "page" or "endpoint", in a table row with a method or under a route, path or URL column, a link target, a `/a/b` path, a quoted error message, a `/plugin:` placeholder and a top-level folder name are skipped. Commands also resolve to the add-on skills of a kit checkout and the built-ins `/workflows`, `/effort`, `/fast` and `/simplify`.
- **doc-hygiene: a few dead citations no longer archive a well-linked doc.** Stale by content now needs at least 3 path citations with half of them dead, and a doc with 3 or more inbound links is never archived on citation evidence; it stays keep with `fix N dead citation(s)`.
- **doc-hygiene: dated rename suggestions use the file's own date.** A report or postmortem rename takes the date of its last commit, else its file date, instead of today's.

## [4.1.1] - 2026-11-13

Adds the doc-hygiene skill for doc names, folders and relevance, and a pilot-readiness appendix in the Drupal rollout plan.

### Added

- **doc-hygiene skill.** `/doc-hygiene` keeps Markdown docs named, placed and linked by one convention: lowercase hyphenated names, a folder per doc type, relative links to files that exist. The skill checks for an existing doc and the name before one is written, `--audit` proposes keep, rename/move, merge, archive or delete for every doc with its evidence and saves a report under `.ai/reports/`, and `--init` writes `docs/conventions.md`. Nothing is changed without your approval. A project overrides the default with `docs/conventions.md` or a `## Docs conventions` section in `AGENTS.md` or `CLAUDE.md`. `write-docs` keeps its output paths and now points to the skill for naming; `write-spec` and `product-brief` link it for docs outside their own outputs. No hook or setting changes. Bare `/doc-hygiene` runs `audit.mjs changed`, which checks the names and links of the Markdown files in `git status`, including files in new folders. The audit prints one line of JSON with per-verdict counts and only the rows that need attention (`--all` prints every row), reads git history once (a few seconds on a repo of hundreds of docs), says when the runner-script check was skipped, and on Codex and Cursor finds the kit registry in the host's runtime folder. Code blocks count as content, the active convention file is never a delete candidate, a dead path citation counts only when its first folder exists in the repo, and an absolute URL that `absoluteLinks` requires is not flagged. `README.md` is allowed in ordered folders such as `docs/adr/`, files in `_archive` folders keep their names, a placed file keeps its folder in a suggested rename, and ADR numbers suggested in one run never repeat. `apply.mjs` edits only the links a plan breaks and leaves every other link byte-identical, follows a redirect through the target's own move, refuses a `redirectTo` the plan deletes, refuses symlinks and paths that leave the repo or land in ignored folders, and the convention rejects `folders` values with `..`, absolute paths or globs, with the line of the bad key. Codex and Cursor installs copy the skill's convention and `SKILL.md` unmapped, so `CLAUDE.md` and `.claude/**` keep their names there.

### Changed

- **Shorter descriptions for generate, investigate and simple-task.** Their descriptions lost a few words each, without changing what they trigger on, so the core skill list still fits the Codex budget with `doc-hygiene` added.

## [4.1.0] - 2026-11-13

ship-feature gets faster and more dependable for teams: review findings are verified with two votes instead of three, confirmed critical and major findings are fixed in a Fix phase before the report, the workflow computes the SHIP / FIX-FIRST / BLOCKED recommendation itself, and every report ends with a per-phase cost table. Specs gain `Manual:` tasks and an optional `tasks-archive.md`, and long specs load. Drupal teams get `docroot/` gates, custom DDEV TLDs, nested-site detection and `/open-pr --link` for Jira. Behaviour changes for Laravel, Next.js and Claude Code users: ship-feature started on `main`, `master`, `develop`, `release/*`, the remote default or a detached HEAD now switches to `feature/<KEY>-<slug>` before it builds; Gates and Fix scope their fixes to the files the run changed, and lint or format failures only in other files no longer block; remaining minor findings no longer block SHIP; `/sdd` launches workflows as `sdd-kit:<name>` and falls back to the bare name; the lesson hook records a verdict only together with its report path; a gate run on Node older than 18 reports `not run (Node 18+ required, found v<x>)`; and nine skill descriptions are shorter. Plugin users: update sdd-kit and its stack add-ons together. Upgrades replace every changed installed file, with backups. The guide gains an "Add tools" section and menus on every page.

### Added

- **Task kinds, tasks-archive.md and unique task ids.** A task whose title starts with `Manual:` is a manual step: it goes to the manual test plan, is never built and never blocks later code tasks; `Gate:` owner gates are unchanged and an unprefixed task is code (case-sensitive, the same rule as `Gate:`). `spec-lint --gates` keeps its `build:` lines and exit codes and adds `manual: <id>. <title>` for open Manual tasks, so `/execute-task` skips them and keeps the spec short of `done` while one is open. Finished tasks may move to an optional `tasks-archive.md` next to tasks.md; spec-lint reads it and fails on an unchecked archived task (`archived task N is unchecked. Fix: move it back to tasks.md`) and on a top-level task id used twice within tasks.md or across both files. The spec format, the tasks.md template, `/write-spec` and the create-spec workflow write the prefixes. `ship-feature` builds only the code tasks: an open Manual task goes to its manual test plan, which names the ids to tick after the steps pass and keeps the spec short of `done`, and it never counts as incomplete; the spec a feature run writes carries the prefixes too, and the result lists the open Manual task ids (`manualTasks`). When an owner gate stops the run after earlier tasks were built, the result and the report carry `resume` as well. Specs that reuse a task id now fail lint: renumber the later task.
- **ship-feature leaves a protected branch before it builds.** When a run starts on main, master, develop, a `release/*` branch, the `origin/HEAD` target or a detached HEAD, a new Prepare step switches each tracked repo that gets a code task, and the repo holding the spec, to `feature/<KEY>-<slug>` (or `feature/<slug>` without a ticket key; the slug is the spec folder name without its timestamp), creating the branch when it does not exist. Uncommitted changes move with the switch, any other branch is left as it is, a missing `origin/HEAD` is ignored and nothing is fetched or committed. When the switch fails, the run stops before Build with `could not leave protected branch "<b>" in <repo>: <git message>. Fix: commit or stash your changes, or switch to a feature branch, then re-run`. The same step changes an approved spec's status to `in-progress`, which the read-only loader never managed to do. The result and the report list the branch of each repo (`branches`).

- **ship-feature fixes confirmed findings before it reports.** A Fix phase now runs between Review and Acceptance. Confirmed findings are numbered `F1..Fn`; each critical or major finding, and each minor one whose yes votes all sized the fix `trivial`, goes per repo to the repo's stack specialist with its file:line, description, verifier reasons and any failing gate output. A finding cited by a repo-relative path goes to the repo whose changed files hold it, so in split repos a frontend finding reaches the frontend specialist. The gates then run again and only the findings the agent reports fixed are re-verified with the two-vote rule; a finding counts as fixed only when two returned votes refute it (one for a minor design finding), and when the votes are missing or split it stays open and the log says `reverify:<dimension> unavailable for "<title>"`. Review is not re-run and nothing is committed. The phase runs at most 2 rounds and stops with one reason, written to the log (`Fix: stopped (<reason>) after <n> round(s); fixed <ids>; remaining <ids>`), to `result.fix` and to the report's Fix section: `gates-red` (green before the round, red after it), `clean`, `no-progress` (the round resolved nothing) or `cap`, checked in that order after each round, and `budget` before a round when a budget is set and under 100k tokens remain. The run's recommendation is now computed by the workflow and returned as `result.recommendation`: SHIP when every code task was built, the gates passed, no critical or major finding remains, acceptance resolved (an acceptance pass that returns nothing after a build logs `Acceptance: did not return — not verified` and counts as not resolved), the e2e test did not fail, no repo carries a warning and the converge audit returned with no gap left unbuilt, so remaining minor findings are listed and no longer block SHIP; an untrusted manifest a repo uses gives BLOCKED and anything else FIX-FIRST. The report path and the SHIP / FIX-FIRST / BLOCKED vocabulary `/open-pr --report` reads are unchanged.

- **ship-feature reports what a run cost.** The result carries `cost: { phases: { <phase>: { agents, tokens } }, probesFailed }`: the agent calls of each phase, the tokens spent while it ran when a budget is set (`null` otherwise) and the agent-name lookups that failed. The report gets a Cost section with the same per-phase table, which prints `tokens: n/a` when the run has no budget, as on the Codex and Cursor bridge, and the log ends with `Cost: <n> agent(s); <n> failed agent-name lookup(s)`. The Report agent now gets counts, ids and file paths (finding ids, file:line, title and fixed or remaining; acceptance step counts and the failed steps; doc paths; the test plan path and step count) instead of whole JSON payloads, so a confirmed finding is listed by file:line and title rather than with a one-line fix.

- **`/open-pr --link <PR URL>` posts a PR link to its ticket.** It accepts a GitHub, Bitbucket or GitLab pull request URL whose host and path hold only letters, digits and `._~%-` (anything else, including a URL with a quote, `$` or a backtick, stops with `not a pull request URL: <url>. Fix: pass the PR's https URL`), takes the ticket key from the spec's `ticket` or the branch name (or asks), and posts exactly `Pull request: <PR URL>` through a tracker MCP tool that can comment on an issue, else `jira issue comment add` with the comment in single quotes, else prints it with paste steps. It reads the ticket's comments first and posts nothing when the link is already there (`could not check for an existing comment` when that read fails), always asks before posting and never writes to the code host. Bitbucket already links a PR whose branch name or title carries the key, so on Bitbucket `--link` is the fallback. `/open-pr` without `--link` is unchanged.

- **Custom DDEV TLDs and query strings in dev URLs.** A Drupal site on a custom DDEV `project_tld` (for example `https://scratch.internal`) is accepted as that repo's dev URL. Stack manifests get an optional `execWrapper.requiresRunning.devUrlFields`, a list of dotted paths into the running check's JSON output (object form only). When the check passes, Detect reports the hostnames found there as the repo's `reportedDevHosts`, and the workflows accept a URL on exactly one of those hosts, over http or https with any port, for that repo only; a host another repo reported is still rejected. A reported host counts only when it ends in a private or reserved name (`internal`, `local`, `lan`, `home.arpa`, `localhost`, `test`, `example`, `invalid`, `intranet`, `private`, `corp`, `home`) or a dev URL suffix such as `ddev.site`; any other host is dropped and logged, so an extra FQDN such as `staging.example.com` or `shop.co.uk`, or an IP address, never counts. Only a first-party or trusted manifest's check is read, and no `.ddev` config file is parsed. The Drupal manifest sets `["raw.primary_url", "raw.urls"]`; Laravel on DDEV keeps the `*.ddev.site` rule. Every dev URL may now end in a query string of letters, digits and `._~=%/-`, so `https://<project>.ddev.site/user/login?destination=/node` is accepted, while a space, quote, backtick, `$`, `;`, `&`, `<`, `>` or `#` still rejects it (docs/stack-manifest.md). The Next.js build-gate guard now single-quotes the dev URL in its curl commands.
- **The guide has an "Add tools" section.** It follows Install on the guide page and lists the pinned third-party skills, the optional MCP servers and the plugin list with copy-ready commands for the selected host. The pinned-skill commands clone the release into a fresh `mktemp -d` directory and run the install script only after that clone succeeds. Its data is generated from the third-party manifest by `tools/gen-guide-third-party.mjs` (`--check` is part of `verify.sh`), so the commands cannot drift from `docs/third-party.md`. On Codex and Cursor the section shows that host's skills folder and points to `docs/hosts.md` for MCP.
- **The example board has the site menu.** The Hireboard board page now shows the same four-link site menu as the other pages, with Example marked as current.
- **Rendered doc pages get an "On this page" menu.** A page with three or more headings lists them, unless its Markdown already opens with its own contents list: a collapsible list above the article (closed by default on phones, open from 768px) and a labelled sticky sidebar from 1100px up. The links use the heading ids the renderer already produces, so existing deep links are unchanged.

### Changed

- **Shorter skill descriptions.** The descriptions of fix-ci, spec-board, product-brief, security-scan, write-docs, deep-review, write-spec, progress and sdd now start with the use case and trigger words and drop the detail their bodies already carry, so the core Codex and Cursor skill list is at or under 7,500 characters by the package build's estimate (it was above the 8,000-character warning). Installed add-ons add their own skills to that list (docs/hosts.md). New `evals/discover-<skill>` cases check that each of the nine still loads from a natural request, and `discover-product-brief-intake` checks that feedback to fold into a backlog still loads product-brief (`--intake`).
- **ship-feature verifies review findings with two votes.** Each finding the Review panel reports gets a correctness and a reproducibility vote, run in parallel, and a third severity vote only when the two disagree or one of them returns nothing; a finding is confirmed with two yes votes, and when both votes are missing it stays unconfirmed and the log says `verify:<dimension> unavailable for "<title>"`. The finder's severity is kept, and each confirmed finding carries the verifier reasons and a `fixSize` (`trivial` only when every yes vote says so). A design finding must name the convention it breaks and its source and cite a file and line; one without them is dropped before verification and the log counts the drops, and a minor design finding gets a single correctness vote.
- **Scoped gate fixes.** In ship-feature and fix-bug, a gate-fix agent may edit only the files the run itself changed (what the Build, gap-build and Fix agents report, without `.ai/specs/`; in the Fix phase also the files the findings cite), reports a violation anywhere else as "pre-existing (not in scope)" and never edits the Must-NOT-change guard tests. A repo where the run changed no file gets no gate-fix call, and the log says `Gates: <repo> failures are pre-existing (this run changed no file there) — not fixed`. Gate results now list the files a failing lint or format gate flags, and a lint or format failure whose files all lie outside the run's changed files counts as a pass with `pre-existing violations only: <n> file(s) this run did not change (not in scope)`, so a legacy codebase's style debt no longer fails every run. Type, test, build and e2e failures, a lint failure without a file list and gates of unknown kind still block. This applies to every stack.
- **Converge builds its last round and keeps manual gaps out of Build.** In ship-feature, the gap tasks the second converge audit finds are now built once and the gates run again, with no third audit; one that fails to build is listed as incomplete (FIX-FIRST), and the built ones are reported as built but not re-audited. The second audit is told the gaps of earlier rounds and the spec's In scope and Out of scope, so it does not raise them again or report out-of-scope work. A gap only a person or a live external system can check is written to tasks.md as `- [ ] N. Manual: <title>` and goes to the manual test plan, never to a build agent. Gap ids still number above tasks.md and tasks-archive.md. The auditor is always told never to add a `Gate:` gap or task; a `Gate:` gap it reports anyway is dropped and logged, its gap ids follow the order it numbered them, and a `Gate:` line it wrote to tasks.md stops the round with `Fix: delete them from tasks.md and re-run` and blocks SHIP. With a spec folder the auditor must return the lines it wrote; without them the gaps are not built and the log says the agent did not report them, and a gap stranded below no gate gets `Check the gap task lines in tasks.md and re-run.` instead of the gate hint. An audit that returns nothing stops with `Converge round <n>: audit did not return — not verified` and blocks SHIP. The result carries `converge: { rounds, stopReason, log }`, with `stopReason` one of `clean`, `cap`, `budget`, `stranded`, `nothing-built` or `unavailable`, and the report's Converge section shows it.
- **fix-bug reproduces with the test runner.** fix-bug's Reproduce step now runs as `test-writer` instead of the read-only `code-explorer`, with each repo's planned test-gate commands (wrapped for DDEV and other exec wrappers), so it can run the failing test path instead of only reading code. It may write a scratch test to confirm the bug but deletes it before it returns, commits nothing and changes no non-test file; any file it reports left behind is logged as `Reproduce left files: <list>`. A repo with no planned test command is reproduced by reading the code and calling what it can reach, with no test written. The regression test is still written and committed by RegressionTest on the `fix/` branch, and a bug that does not reproduce still ends NEEDS-INFO. RootCause is now verified with a correctness and a reproducibility vote and a tie-break only when they split or one is missing; two yes votes confirm it.
- **Workflows resolve agents for the install they run in.** After Detect reports `discovery.mode`, a plugin install tries `sdd-kit:<name>` and `<plugin>:<name>` first and a file-copy install tries the bare name first, so a pure install no longer spends a failed lookup per agent. Mixed and unknown installs, and calls made before Detect returns, keep the 4.0.2 order. A form an install rejected is not tried again by later calls, and calls that start together for the same agent run at once instead of waiting for the first one's whole agent run; every workflow counts its agent calls per phase (and failed lookups) for the run report.
- **/sdd launches workflows by their plugin names.** `/sdd`, its route references, `/write-spec --background`, `/deep-review`'s audit offer and USAGE-EXAMPLES now call `Workflow({ name: "sdd-kit:<name>" })` and retry once with the bare name when the call fails with "not found", as a file-copy install registers it; any other error is not retried. The rule lives once in the sdd skill (Workflow names). The ship-feature route reference lists the new Prepare and Fix phases, the two-vote review and the round-2 gap build, and its result fields and SHIP rule match the workflow. The bridge tools on Codex and Cursor keep the bare names.
- **Candidate lessons come from real verdicts.** The `lesson-nudge.sh` Stop hook no longer fires on any `BLOCKED`, `CHANGES_REQUIRED` or `NOT-RESOLVED` text and now catches FIX-FIRST. It records a workflow verdict only when one tool result, or one background task notification (how a Workflow result reaches the transcript), holds both `"recommendation"` (FIX-FIRST, BLOCKED or NOT-RESOLVED) and a `"reportPath"` under `.ai/reports/`, and a review verdict only when one assistant message holds CHANGES_REQUIRED or BLOCKED and a `.ai/reviews/REVIEW-<name>.md` path, as the `/deep-review` summary does. The lesson's excerpt is `<verdict> <report path>` and verdicts are deduped per session per report, so two runs with different reports give two lessons and skill text that mentions a verdict gives none. User corrections and fix-bug Prevention items are still recorded once per session, and several signals at one stop are now all recorded. `/learn` offers to drop pending lessons with an empty excerpt and removes nothing without a yes. The hook wiring is unchanged (src/hooks/README.md, Candidate lessons).

### Fixed

- **Gates name an old Node instead of a broken install.** `/lint`, `/run-tests` and `verification-gates` now ask for the gate plan through `stack-trust/scripts/launch.cjs`, a small CommonJS launcher that checks the Node version before the planner loads. With a `node` older than 18 first on PATH every gate is reported `not run (Node 18+ required, found v<x>). Fix: put Node 18+ first on PATH` (the launcher exits 3), and with no `node` at all `not run (node not found on PATH). Fix: install Node 18+ and put it first on PATH`; `not run (gate planner unavailable). Fix: reinstall sdd-kit` is kept for other failures. `/framework-doctor` adds the check `Node: v<x> (18+ required)`, a FAIL below 18 or when node is missing.
- **Stack detection finds a site one level down.** When nothing matches at the project root, `install.sh`, the Codex and Cursor installers and the session-start stack hint now test each subdirectory one level down (skipping `vendor`, `node_modules` and dot directories) for the stack markers and for the composer or npm packages the stack manifests list, so a repo that keeps its Drupal site in `site/` gets the drupal add-on and prints `Detected drupal (site/composer.json: drupal/core)`; a directory name holding `&` or `|` is printed as it is, the same by every installer. The hint reads which file and dependency lists hold each kind of package from a new `packageFiles` table in the generated `workflows/lib/stacks.json`. Each add-on names its first match in byte order of the subdirectory names. A root match still decides alone, so every root-level result is unchanged, and the stack manifests are unchanged. Workflows still run from the repo root: for a site in a subdirectory pass `repos: { backend: "site" }` (INSTALLATION.md).
- **Drupal sites on the `docroot/` layout get their gates.** The Drupal manifest gains `PHPCS (docroot)` and `PHPUnit (docroot)`, the same commands on `docroot/modules/custom` with `-c docroot/core`, so an Acquia-style site no longer skips every gate and can reach SHIP. The `web/` gates are unchanged. Each docroot variant also skips when `web/modules/custom` exists, so a `web -> docroot` symlink runs only the `web/` gates. Web roots other than `web/` and `docroot/` still need a root `phpcs.xml.dist` and `phpunit.xml.dist` for the project-ruleset and project-config gates. The Debug scan also greps `docroot/modules/custom/` and `docroot/themes/custom/`. A gate with a list of requirements now names only the unmet ones in its skip text, for example `not run (requires web/modules/custom)` instead of all three entries. The gate planner knows them from its probe, and Detect reports them in an optional `missingRequires: [{ gate, entries }]`; entries the gate does not declare are dropped, and without them the whole list is shown as before. The single-file form (`not run (<file> not installed)`) is unchanged. The `drupal-backend-dev` agent and the `drupal-11` skill now write module paths as `<docroot>/modules/custom` (docroot from `.ddev/config.yaml` or the composer scaffold `web-root`), no longer tell you to create `web/modules/custom`, and say to pin `drupal/core-dev:^<core major>.<minor>` on Drupal 10 sites.
- **Long specs load in ship-feature, with accurate load errors.** `ship-feature {spec}` no longer asks the loader to return tasks.md verbatim: it returns only the top-level task lines outside HTML comments (an inline comment is cut from its line, so `- [ ] 2. Gate: owner sign-off <!-- note -->` still counts as the gate, as in spec-lint), from tasks.md and from `tasks-archive.md` when there is one, so a spec with hundreds of finished tasks loads and builds its open task instead of stopping with `tasks.md text holds no "- [ ] N." task line`. The loader is read-only now and no longer flips the spec status. Each stop names its cause and the fix: a folder that matches nothing, a loader that returned nothing, a tasks.md without task lines, a spec whose tasks are all done, an owner gate (the result adds `resume`, the call that continues the run once the owner ticks the gate) and a spec with only `Manual:` tasks open; `spec not found or all tasks complete` is gone. Converge gap tasks are numbered above the highest id in tasks.md and tasks-archive.md, and the auditor returns only the task lines it wrote.
- **Drupal docroot/ gates follow where Drupal core is.** The `PHPCS (docroot)` and `PHPUnit (docroot)` gates now skip only when `web/core/lib/Drupal.php` exists (skip text `skipped — web/core/lib/Drupal.php present`), so a stray `web/modules/custom` folder in a `docroot/` site no longer switches them off. A `web -> docroot` symlink still runs only the `web/` gates. The `drupal-11` scaffold script, run without a module path, creates the module in the `modules/custom` folder of whichever of `web/` or `docroot/` holds Drupal core, and stops with a Fix hint when neither does, instead of always creating `web/modules/custom`.
- **The Drupal lint hook stays inside the project.** `drupal-lint.sh` looks for `vendor/bin/phpcs` and `.ddev/config.yaml` only up to the project boundary: `CLAUDE_PROJECT_DIR` when the edited file is inside it, else the file's git top level. A phpcs binary or a DDEV project in a parent folder is never run; with no boundary the hook does nothing.
- **fix-bug keeps an over-long ticket key out of the branch name.** A ticket key longer than 64 characters is no longer put into the `fix/<KEY>-<slug>` branch, so the branch stays a valid ref name (`fix/<slug>`); keys that are not uppercase Jira-style keys were already left out.
- **Ticket keys are checked before they reach a path or a command.** fix-bug, ship-feature and create-spec now keep a ticket only when it is an uppercase tracker key such as `PROJ-123` of at most 64 characters; anything else is dropped with `Ticket "<value>" ignored: it is not an uppercase tracker key. Fix: pass the key alone, for example { ticket: "PROJ-123" }`. Before, a ticket holding shell characters went unchecked into the fix-bug and ship-feature report paths and the spec folder name the agent creates in the shell. ship-feature also names its report after the spec folder only when that name is a plain file name.

## [4.0.2] - 2026-11-12

Drupal projects on DDEV get rules, hooks and gates for repos below the DDEV root, `/fix-ci` and `ci-cd` learn Bitbucket Pipelines and GitLab CI, and several core skills stop assuming a Laravel project. Behaviour changes for Laravel, Next.js and Claude Code users: a stopped Laravel DDEV project is no longer started by a gate (run `ddev start` first); a fresh install with `--stack=<x>` now includes the devenv add-on (opt out with `--with=none`); force pushes to the remote default branch and to `SDD_KIT_PROTECTED_BRANCHES` are blocked; `/write-spec` can raise new Open questions from documented business rules; `/execute-task` and `/simple-task` route by repo instead of task keywords; `/write-docs` no longer prescribes a Laravel layout; `/fix-ci` picks the CI provider from the origin host; and the `ddev` skill now loads for Drupal prompts too. Plugin users: update sdd-kit and its stack add-ons together. Upgrades replace every changed installed file, with backups. The new Drupal paths are covered by tests against a scripted `ddev`; a recorded run on a real DDEV project is still to come, so Drupal stays an early preview. The published guide is reorganised into eight sections with a shared top menu and a reference index.

### Added

- **Drupal add-on: rules, hooks and testing guidance.** sdd-kit-drupal now ships path-scoped rules (`drupal-module`, `drupal-tests`, `drupal-config`, `drupal-access`; file-copy installs), a test-first hook and an async PHPCS lint hook, and a `drupal-11` testing reference (Unit, Kernel and Functional base classes, `$modules`, `@group`, SIMPLETEST variables). The test-first hook blocks edits to custom-module Controller, Form, Service(s), Access and EventSubscriber classes until the module's `tests/src` has a test named after the class or naming it. It only warns for Plugin and Entity classes and leaves classes directly under `src/` unguarded; `CLAUDE_SKIP_TEST_FIRST=1` bypasses it. The deny reason goes to stderr, so Claude, Codex and Cursor see it. The lint hook uses the PHPCS gate's standard and runs through `ddev exec --dir` when the DDEV project (in the repo or a directory above it) is running, otherwise with host PHP. It never starts DDEV and stays silent when the standard is not installed. Plugin users: update sdd-kit and sdd-kit-drupal together.

### Changed

- **Installer stack default follows the project.** A fresh file-copy `--project` install without `--stack` picks the stack whose root markers or composer/npm packages it finds (`web/core/lib/Drupal.php`, `docroot/core/lib/Drupal.php` or a `composer.json` requiring `drupal/core` -> drupal; an `*.xcodeproj` -> ios) and prints `Detected <stack> (<file>)`. It keeps laravel,nextjs when it finds none, or only Laravel/Next.js/Nuxt markers. devenv now joins every fresh full install including with `--stack` (not `--stack=none` or `--minimal`; opt out with the new `--with=none`, fresh installs only). This changes the 3.0 rule that `--stack` excluded devenv. Codex and Cursor installs follow the same rules; `--user` installs and upgrades never detect, and nested project layouts still need `--stack`.
- **Stack manifests: optional `packages` field.** `packages: { composer: [...], npm: [...] }` names packages whose presence in the project root's composer.json or package.json suggests the stack; the installers read it for the default stack (docs/stack-manifest.md). The drupal manifest declares drupal/core and drupal/core-recommended and gains the `docroot/core/lib/Drupal.php` marker.
- **DDEV skill covers Drupal.** The `ddev` skill's description, quick reference, commands and config examples now cover Drupal projects (`ddev drush`, `type: drupal11`, `docroot: web`) next to the unchanged Laravel and Next.js ones; its debugging, database and MCP references gain Drush examples; the `drupal-11` skill shows the `ddev drush` and `ddev composer` forms; and the module scaffold prints `ddev drush en` when the module sits in a DDEV project, including one nested below the DDEV root.
- **/write-spec reads the Golden Triangle.** Step 2 now reads the files under "Always load" in CLAUDE.md or AGENTS.md (default `docs/context/business-rules.md`, `docs/context/architecture.md`, `docs/api/api-contracts.md`, the same as the create-spec workflow), looking in each repo root and then the workspace root. Acceptance criteria cite documented rules by `BR-NN` id, or by `business-rules.md#<heading>` when a rule has none. A request that contradicts a documented rule, a brief rule whose text differs from business-rules.md, and each cited rule still marked `**Validation**: needs human validation` become unchecked Open questions that hold the spec from approval, so projects with populated rules may see questions 4.0.1 did not raise. `brs` still lists only product-brief ids, as in the create-spec workflow. With no triangle files the hand-off suggests `/write-docs --type=all`; `--background` leaves the read to the workflow.
- **`/execute-task` and `/simple-task` use each repo's stack specialist.** The implementer is the `agent.name` from the repo's stack manifest (first-party, an approved overlay, or the first-party stack an extending overlay builds on), tried bare and then as `<agent.plugin>:<name>`. Routing now goes by repo and stack, not by task keywords: a single repo gets its own specialist even for UI work, and a frontend subfolder gets the frontend specialist only when it is detected as its own repo. With no specialist (key `other`, an untrusted non-extending overlay, or a missing add-on), the task is built in the session and the skill says so. Drupal tasks now go to `drupal-backend-dev` and iOS tasks to `ios-mobile-dev`. `/execute-task` records the resolved specialists in its session state. The core neutrality check now also flags specialist agent names.
- **/fix-ci and ci-cd beyond GitHub Actions.** /fix-ci picks the CI provider from the origin host (as /open-pr does) and asks only when the host is unknown or its config files conflict. It resolves a Bitbucket or GitLab PR, branch or pipeline URL to the failing run, reads the step log through glab or a read-only Bitbucket API call (BITBUCKET_EMAIL and BITBUCKET_API_TOKEN), and its diff guard also flags `allow_failure`, `after-script`, `when: manual|never` and `trigger: manual` and checks .gitlab-ci.yml, .gitlab/ and bitbucket-pipelines.yml. ci-cd and devops-engineer write and validate all three providers. GitHub runs use the same gh commands as before.
- **Protected branches.** `block-dangerous.sh` blocks force pushes to `main`, `master`, the remote default branch (`refs/remotes/<remote>/HEAD`, so `develop` on a git-flow repository) and any branch matching `SDD_KIT_PROTECTED_BRANCHES` (names or globs separated by spaces or commas; it only adds branches). It catches the flag wherever it sits, `-uf`, `--force-with-lease`, `--mirror`, abbreviations such as `--force-with` and `--mirr`, and the `+branch`, `HEAD:branch`, `refs/heads/branch`, `heads/branch`, wildcard (`refs/heads/*`), `HEAD`, quoted, `git -C dir`, `git -c ...`, `cd dir &&` and no-refspec (current branch and upstream, or every branch in `matching` mode) forms, as well as `sudo`, `env`, `bash -c` and subshell wrappers. A push through an alias defined inline with `-c alias.<name>=` is blocked too. It reads each command segment on its own, so `mainline-fix` and a later `echo main` no longer trigger a block, and it calls git only for commands that look like a forced push. Deleting a branch is not checked. `prompt-preflight.sh` uses the same wording and also matches `develop`.
- **Guide site reorganised into eight sections.** The interactive guide now reads Start, Install, Quickstart, Routes, Commands, Example, Catalog and Help. Former top-level blocks live on as sub-blocks with their old ids, so deep links keep working: `which-route`, `map`, `pipeline` and `spec` under Routes; `after`, `everyday`, `addons`, `hooks` and `workflows-direct` under Commands; `board` under Example. The old `#primer` section is an alias for `#start`. The header carries a site nav (Guide, Adopt, Reference, Example), `reference/index.html` is a new grouped index of the reference pages, and add-on blurbs now come from each add-on's plugin.json. Install commands are unchanged.

### Fixed

- **Laravel DDEV running check.** Laravel's DDEV running check is now `ddev describe -j` with `raw.status` equal to `running`, like Drupal's, so a stopped project reports its wrapped gates as `not run (ddev not running)` and neither a gate nor the gate planner starts it. Run `ddev start` first. Plugin users: update sdd-kit and sdd-kit-laravel to the same version; until then Detect logs a stale-manifest line and uses the core's copy.
- **Drupal repos below the DDEV project root.** The Drupal manifest's exec wrapper gains `workdir` (`--dir`, `/var/www/html`): Detect and the gate planner also look for `.ddev/config.yaml` in the directories above the repo, up to the filesystem root, so a Drupal site in `<root>/drupal` with `<root>/.ddev` runs its gates as `ddev exec --dir /var/www/html/drupal <gate>`. This works whether Claude is opened at `<root>` or in `<root>/drupal`. Wrapped Drupal gate output reports repo-relative paths (`web/modules/...`, `../vendor/...`) instead of `/var/www/html/...`. `trust-store.mjs plan` returns `wrapper.prefix` and `pathMap` for the commands `/lint` and `/run-tests` write themselves, and reports the wrapped gates unreachable, with a Fix line, when the container cannot enter that directory. When the repo's path from the marker directory holds characters a gate command does not carry (a space, for example), the workflows and the planner both report the wrapped gates unreachable instead of running them at the DDEV root. Laravel is unchanged and still needs `.ddev/config.yaml` in the repo. Stack manifests get an optional `execWrapper.workdir {flag, root}` for wrappers whose working-directory flag directly follows the command (docs/stack-manifest.md).
- **Drupal 10.3 support in generated code.** Generated modules and the `drupal-11` skill declare `core_version_requirement: ^10.3 || ^11`. The skill no longer recommends the contrib-only `EntityHookEvents` and now says when to use procedural hooks (10.3 to 11.0) or `#[Hook]` classes (`^11.1` only). The stray annotation import in the queue-worker example is gone. The add-on is labelled Drupal 10/11; the skill keeps the name `drupal-11`.
- **Stack-neutral /write-docs.** /write-docs extracts by concept (route registry, validation, access checks, DI configuration) and loads the stack's conventions or scaffold skill to pass its exploration recipe to code-explorer; the Drupal add-on now ships one. The context templates ship inside the skill, so plugin, Codex and Cursor installs have them. The architecture template no longer prescribes a Laravel module layout or response envelope, and the business-rules template marks its currency section as an example. Generated business rules get `BR-NN` ids and a `**Validation**: needs human validation` line, and a project with no route registry or API handler gets no api-contracts.md. API contracts cite the handler as file:line (plus Class@method where the stack has one); existing contracts are merged, not rewritten. Plugin users: update sdd-kit and the stack add-ons together.
- **Ticket keys in commit scopes.** `check-commit-msg.sh` accepts a ticket key as the scope (`feat(PROJ-123): ...`, also `MY_PROJ-1`), and its block message shows where a key can go. The recommended form still puts the key at the end (`feat(refunds): ... (PROJ-123)`).
- **Branches before commits.** `/sdd` proposes `git switch -c <fix|feature>/<KEY>-<slug>` in its launch confirmation when a repo is on a base branch (detached, `open-pr.base`, the origin default, main, master, develop or release/*), including the approve-and-build path. fix-bug creates a `fix/` branch itself before its checkpoint commit, and the fix-bug and greenfield-build checkpoints use Conventional Commits subjects that the kit's hook accepts.
- **bugfix/ and hotfix/ branches in /open-pr.** The ticket key is read case-sensitively from `feature/`, `fix/`, `bugfix/` and `hotfix/` branches (lowercase look-alikes such as `ie11-1` are ignored, and a lowercase key is confirmed with the user). On a bug-prefixed branch, the bug-fix option is recommended first.

## [4.0.1] - 2026-11-11

Drupal projects on DDEV get the same quality gates, dev-URL rule and specialist agent as Laravel ones. Claude Code behaviour is unchanged apart from the files listed below. The Drupal path is covered by tests against a scripted `ddev`; a recorded run on a real DDEV project is still to come, so Drupal stays an early preview.

### Added

- **Adopt page.** The interactive guide gains `adopt.html`, the launch plan for bringing the kit to any project in levels 0 to 10 (goal, steps, done-when check and common failure each, with Laravel and Drupal examples, the checklist and the stuck table), linked from the Tech lead role. Its data is generated from `docs/adoption/launch-recipe.md` by `tools/gen-guide-adopt.mjs`, and `verify.sh` fails when it is stale.

### Changed

- **Drupal gates and DDEV hosts in 4.0.1.** Drupal gets the DDEV wrapper, five quality gates and the `drupal-backend-dev` agent; manifests gain `requires` lists, an object `requiresRunning`, `devUrlHosts` and overlay `extends`; the gate skills take their commands from `trust-store.mjs plan`; `/open-pr` checks `gh auth status` for the origin host.
- **One dev-URL rule on every stack.** A run's `url` argument must now be a local dev URL (localhost, 127.0.0.1, [::1], *.localhost, *.test or *.ddev.site); any other value is ignored with a log line. `*.ddev.site` URLs are accepted on every stack.
- **`/open-pr` render mode and non-GitHub origins.** `--render` (alias `--dry-run`) writes the PR body files and prints the push line and the host's next step without any gh call, commit or push. Bitbucket and GitLab origins render automatically (Bitbucket prints its create-PR URL, GitLab a push with merge-request options), other hosts use `gh auth status --hostname <host>`, and the base branch resolves without gh. Behaviour change: a github.com origin whose gh is missing or not authenticated now renders with a Warn row (`Fix: gh auth login`) instead of stopping with a Block.
- **Gate planner matches the workflows.** `trust-store.mjs plan` fills `<pm>` and `<pmx>` from the repo's lockfile (with a notice when there is more than one), checks every `requires` path in one wrapped call within a 60-second limit, leaves gates with no `kind` out of `--kinds` and filters before probing, matches `unless` globs per path segment, and says so when key `other` has no gates. An extending overlay keeps the inherited wrapper fact, so its gates never run unwrapped.
- **Overlay dev URLs and review.** A trusted overlay's `devUrl` is used only when it passes the dev-URL rule, and `/stack-trust` shows `devUrl`, `visual`, `acceptance`, `conventions` and `notes` before approval. `/open-pr` resolves SSH host aliases with `ssh -G`, so a `git@github-work:` origin keeps the GitHub flow.
- **Spec board search box.** The search placeholder uses the themed muted colour (readable in dark mode) and a shorter text, and the spec count lines up with the Sort and Filters controls on narrow screens.
- **DDEV skill names the Drupal wrapper.** The "Quality gates in a DDEV project" section of the `ddev` skill now covers the Laravel and Drupal manifests and the Drupal running check (`ddev describe -j`), and its HTTPS note covers `mkcert -install`, `*.ddev.site` dev URLs and the unsupported custom `project_tld`.

### Fixed

- **Plugin-mode rule templates.** GETTING-STARTED fetches only the core tests rule from `share/` and points to each add-on's `rules/` folder for the stack rules; the old `share/templates/rules/` URLs for the stack rules returned 404 since 3.0.

## [4.0.0] - 2026-11-10

SDD Kit now runs on Codex and Cursor as well as Claude Code. Claude Code behaviour is unchanged apart from the files listed below. Upgrading: [Upgrading from 3.x to 4.0](https://github.com/stasmarkov/sdd-kit/blob/main/share/docs/INSTALLATION.md#upgrading-from-3x-to-40). Codex and Cursor ship as an **unverified preview**: they are tested in this repo's suites, not yet in recorded real-host sessions ([docs/hosts.md](https://github.com/stasmarkov/sdd-kit/blob/main/docs/reference/hosts.md)).

### Added

- **Codex and Cursor hosts (preview).** `install.sh --host codex|cursor` installs the kit into `.codex/` / `.agents/skills/` or `.cursor/`, and per-host plugin packages are built under `hosts/<host>/`. Skills, agents, rules and hooks are converted per host from one source, and the build fails on any Claude-only path left behind. Codex and Cursor support was contributed by Bogdan Konkevich, ported from his fork.
- **Workflow bridge.** An MCP server (`adapters/bridge/`) runs the background workflows on hosts without Claude Code's Workflow tool: every agent call becomes a job the host claims, runs with its own subagent and submits, with durable state, resume after a restart and a completion review. See `docs/workflow-bridge.md`.
- **Host-neutral hooks.** One dispatcher runs the kit's hook scripts on Codex and Cursor, translating their payloads, and fails closed for the guard scripts. Known gaps per host are listed in `docs/hosts.md`.
- **Guide host selector.** The interactive guide shows install steps, commands and the catalog for Claude Code, Codex or Cursor.

- **Vendored security-audit skill.** Cloudflare's security-audit skill (MIT, pinned upstream commit `c1c8a8c1471069fb0e188eeaff69b8e8db6564a8`) is vendored in `src/skills/security-audit/` with path-only changes, shipped in minimal and full installs, and credited to Cloudflare in `docs/third-party.md`.
- **security-audit workflow.** `security-audit` is a new background workflow that audits a scope for vulnerabilities with the vendored skill's report schema and validators, and writes a validated ledger and findings report. It is the only workflow added since 3.1.0.
- **security-hunter agent.** A new read-only core agent without memory runs the security-audit workflow's hunters, coverage critics and verifiers, so independent votes share no state; it ships in every install, `--minimal` included.
- **LF line endings for the vendored skill.** The repository and the distribution tree ship a `.gitattributes` rule that keeps `skills/security-audit/` LF, so the workflow's hash pin also holds on Windows checkouts.
- **/sdd security audit route.** `/sdd` gains an `audit` route that launches the `security-audit` workflow, and offers that audit after ship-feature when a confirmed finding has dimension security or the spec has an authorization, personal-data or privacy NFR. The existing routes and their launch calls are unchanged.
- **Security tool differentiation.** `/deep-review` prints a one-line security-audit offer after its report (not with `--format=json`), and `security-scan`, the routing guide and USAGE-EXAMPLES section 10 explain how the quick scan, the security-auditor agent and the security-audit workflow differ.
- **Host-aware trust store and new-stack.** `--host claude|codex|cursor` on the stack-trust and new-stack scripts and the host-aware registry: each host keeps its own trust store, and the generated registry region of every workflow, `lib/stacks.js` and `lib/stacks.json` carries the host table. Without `--host` nothing changes.
- **Trust store guard.** `block-dangerous.sh` blocks shell writes to the Claude, Codex and Cursor trust stores; the paths are generated into a marked region. Under Claude it also refuses a subagent's quoted or escaped `--approve`, matches the store name and paths without regard to case, and treats a glob that matches the store file name as naming it. `verification-gates` pins the regenerated `trust-store.mjs` hash.
- **Hooks doc.** `hooks/README.md` documents the limits of the trust store guard.

### Changed

- **Strict YAML skill frontmatter.** Five descriptions with an unquoted `: `, one with an unquoted ` #`, and every unquoted `metadata:` value are quoted so strict YAML parsers accept the skills. The parsed strings are unchanged, so the catalog and the reference indexes do not change.

### Fixed

- **Commit-message hook reads the first `-m`.** `check-commit-msg.sh` checks the first line of the first `-m` or `--message` value, so a body passed as a second `-m` is no longer taken for the subject, and a multi-line message is checked by its first line.
- **Greenfield acceptance.** greenfield-build passes the architecture decisions to the scaffold, CI, slice and acceptance agents, and acceptance returns one evidence-backed `architectureChecks` entry per decision. The recommendation is computed from the evidence: a failed, missing or duplicate check, a failed journey step, no steps, or a broken link means `FIX-FIRST` even when the agent reports `resolved=true`. The CI step honours a local-only runner when the architecture picks one. The result adds `architecturePlanSound` and `architectureImplemented`; `architectureSound` now requires both. Contributed by Bogdan Konkevich.
- **Pinned URLs.** Plugin-mode template URLs in the docs name the current release.

## [3.1.0] - 2026-10-26

### Changed

- **1.x redirect stubs.** The 1.x redirect stubs stay in 3.1.0; removal is scheduled for a later release.
- **Core agent resolution order.** Workflows now try the qualified `sdd-kit:<name>` first and the bare name second for core agents; specialist order is unchanged.
- **Playwright prefixes.** `BROWSER_GUIDE` accepts both the project prefix `mcp__playwright__` and the plugin prefix `mcp__plugin_sdd-kit_playwright__`.
- **Next.js 16.** The ESLint gate falls back to `<pmx> eslint .` when the repo is on Next.js 16 or later and its lint script still calls `next lint`.
- **3.x docs.** The install, first-session, plugin-mode, team-marketplace, multi-repo and contributor docs, the guide and the Hireboard chapters describe the 3.x install (preset first, `--stack`).
- **Threat model.** `docs/stack-manifest.md` notes that repository-supplied settings `env` values sit outside the threat model.

### Added

- **Several frontends.** `args.repos` accepts an array of `{ path, role, url? }`; Visual and Acceptance run one browser pass per frontend, one at a time, and Visual skips a frontend with no changed UI. See `docs/multi-repo.md`.
- **Wrapper-aware gates.** A stack manifest can declare `execWrapper`, and gates can declare `requires` and `lintFix`.
- **Spec gates.** `spec-lint --gates` stops builds at an unchecked `Gate:` task; `open-pr` runs `spec-lint --verified` and warns on missing approval.
- **fix-bug checkpoint.** The regression test is committed and checked for changes before the verdict.
- **Published-path check.** `tools/dist/published-paths.txt` is verified by `tools/check-dist.sh`.
- **Installer.** Unowned files at staged paths are kept, and the five newest backups are retained.

### Fixed

- **Installer backup pruning.** Pruning `.claude/.framework-backups/` considers only `<stamp>` entries directly inside it, removes a symlinked entry as a link without following it, and stops the install before any change when the folder itself is a symlink, so it never writes or deletes files outside `.claude/`.
- **1.x upgrades.** A 1.x install has no manifest, so the unowned-file guard kept every 1.x kit file at a path 3.x still ships (stale hook scripts such as `token-budget.sh`). A file that matches a version a 1.x installer placed there (`src/scripts/kit-1x.sha256`, generated by `tools/gen-retired-hashes.sh`) is now backed up and replaced.
- **Trust check exit code.** `trust-store.mjs check` exits 2, the rejected code, for a manifest that is not valid JSON; an unreadable file still exits 1.
- **PreToolUse deny output.** `token-budget.sh`, `laravel-test-first.sh` and `nextjs-test-first.sh` now emit `hookSpecificOutput` with `permissionDecision: "deny"` instead of the top-level `decision: "block"`, the PreToolUse form documented at https://code.claude.com/docs/en/hooks (checked 2026-10-26). Exit codes and the `CLAUDE_SKIP_TEST_FIRST=1` bypass are unchanged.
- **framework-doctor mixed-mode check.** It now finds file-copy agents nested at `.claude/agents/<addon>/<agent>.md` that shadow an enabled plugin's agent, and warns when a kit hook script is wired both by an enabled plugin and in `.claude/settings.json`, with the `enabledPlugins` false fix. Sample headers show `v<version>` instead of `v2.0.0`.

## [3.0.0] - 2026-10-22

SDD Kit 3.0 makes the core stack-neutral. Laravel, Next.js and the dev-environment tooling move into add-on plugins that the installer and the preset bring back by default. See [Migrating from 2.x](#migrating-from-2x).

### Changed

- **Stack components moved into add-ons.** The Laravel agent, skills, rules, hooks and the contract-sync template now live in `sdd-kit-laravel`; the Next.js agent, skills (including TypeScript and Tailwind), rules and hooks in `sdd-kit-nextjs`; docker and ddev in the new `sdd-kit-devenv` add-on. The laravel-boost, ddev and vercel optional MCP entries and the php-lsp and typescript-lsp third-party entries moved with them. Skills keep their names, so `/laravel-12` and `/migrate-db` still resolve in file-copy installs.
- **Lint and test-first hooks** are now add-on scripts (`laravel-lint.sh`, `laravel-test-first.sh` and the Next.js pair) with the same patterns, matchers and messages. The git and CI hook scripts run per-stack fragments from `hooks/<stage>.d/`.
- **Stack manifests.** Stack data gains gate kinds, `unless` globs, markers, scaffold and CI fields. Teams can declare their own stack in `.claude/stacks/<name>.json`; unreviewed manifests do not run until `/stack-trust` approves them. See `docs/stack-manifest.md`.
- **Gate commands come from an allowlist.** Workflows run only the catalog gates of a kit stack, the gates of an approved overlay manifest, or, for an unrecognized stack, a gate template of the core `other` manifest proved by an evidence file and a script name. Detection, scaffold and contract-sync output only select among these. A repo whose stack comes from a rejected manifest reports its gates as not run. `/stack-trust` adds a fourth Read rule, `Read(~/.claude/plugins/cache/**)`, for installed plugins' manifests.
- Every manifest and the marketplace are at 3.0.0.

### Added

- **Preset `sdd-kit-laravel-nextjs`**: one plugin that depends on the core and the Laravel, Next.js and devenv add-ons.
- `install.sh --stack=LIST` and `--prune`, and install prompts for stacks and add-ons.
- `/new-stack` scaffolds a stack add-on or a project overlay; `/stack-trust` approves overlay manifests.
- A SessionStart hint (`scripts/stack-hint.sh`) that suggests the matching stack add-on once per project.
- `tools/spec-lint.mjs`, run by `/write-spec` and `/sdd` before approval, and a core neutrality check in `verify.sh`.

### Migrating from 2.x

**Plugin mode.** Install the preset to keep the 2.x behaviour: `/plugin install sdd-kit-laravel-nextjs@sdd-kit`. It installs the core plus the Laravel, Next.js and devenv add-ons. Or install only the add-ons you use (`sdd-kit-laravel`, `sdd-kit-nextjs`, `sdd-kit-devenv`). Skill and agent namespaces follow the plugin that ships them: `/sdd-kit-laravel:laravel-12` replaces `/sdd-kit:laravel-12`, and the specialist agents become `sdd-kit-laravel:laravel-backend-dev` and `sdd-kit-nextjs:nextjs-frontend-dev`. Plugin dependencies resolve in the Claude Code CLI; claude.ai and Cowork may not install dependencies automatically, so install each add-on by hand there. When a project matches a stack that has no add-on enabled, a SessionStart hint prints the install command once.

**File-copy mode.** Re-run `install.sh` from the new release; to name the stacks explicitly, run `install.sh --stack=laravel,nextjs`. With no `--stack`, it still installs the Laravel and Next.js add-ons; a fresh install adds devenv even when `--with` names other add-ons, so `--with=ops` installs laravel, nextjs, devenv and ops. The installer moves the stack agents, skills, rules and hooks to their add-on paths, retires the old paths, and backs up every file it overwrites or removes to `.claude/.framework-backups/<timestamp>/`. User-modified files are never deleted. A same-name agent guard drops the staged copy of an agent when a user agent with that name already exists and prints the fix. Old `lint-check.sh` and `test-first-check.sh` hook entries are removed from `settings.json`, so a stale copy cannot fire next to the add-on hooks; `/framework-doctor` reports leftovers that shadow a plugin add-on. On an upgrade, flags and prompt answers only add add-ons; `--prune` makes the installed set exactly the selection (stacks exactly `--stack`, non-stack add-ons exactly `--with`, or the installed ones when `--with` is omitted).

**Not run.** Plugin evals were not run for 3.0.0.

## [2.1.1] - 2026-10-21

### Changed

- **One interactive guide.** `docs/guide/index.html` is now the single guide, with every section on one page: primer, install, quickstart, route picker, routes map, pipeline, spec anatomy, hooks, workflows, the Hireboard example, spec board and the searchable catalog. A Cmd/Ctrl+K command palette searches sections, routes, workflows, skills, agents, Hireboard chapters and example specs. The page shows the kit version, and `verify.sh` fails when it differs from `VERSION`.
- `field-guide.html`, `flow-map.html` and `terminal.html` are redirect stubs that keep old deep links working, including the terminal's command aliases. The README embeds the new desktop screenshot.
- **Markdown pages on the published site.** Every Markdown file the site serves (the Hireboard chapters and artifacts, the reference docs, and now Getting started, Installation and Usage examples) also gets an HTML page in the guide's styles, with light and dark themes and working heading anchors. Links between site pages open those pages; folders without a README open on GitHub.

## [2.1.0] - 2026-10-20

### Changed

- **The self-extracting installer is removed.** `build.sh` no longer writes `dist/claude-framework-installer.sh`. Use `install.sh` from a clone of the distribution repo, or `npx`. Plugin archive names are unchanged.
- **Stack data now has one hand-edited source.** Edit `src/plugins/<stack>/stack.json` (or `tools/stacks/runtime.template.js` for shared code) and run `node tools/gen-stacks.mjs`; it writes `src/workflows/lib/stacks.js` and the registry region of the six workflows. `verify.sh` runs the generator in `--check` mode, and `build.sh` regenerates before verifying. `install.sh` derives its add-on list from `src/plugins/*/.claude-plugin/plugin.json`. Behaviour matches 2.0.1 except for the deviations below.
- DV-1: a workflow logs one line when a specialist agent cannot be resolved and falls back to the default agent.
- DV-2: ship-feature contract-sync omits the route-list sentence for backends without a route-list command.
- DV-3: add-ons are listed alphabetically in `install.sh` help and error messages.

### Added

- **Separate distribution repo (2.1.0).** Releases are published to the public repo `stasmarkov/sdd-kit` by CI. The interactive guide and the Hireboard worked example ship in that repo's `docs/` folder, served by GitHub Pages at <https://stasmarkov.github.io/sdd-kit/>. `build.sh --dist DIR` writes the distribution tree locally; CONTRIBUTING documents the signed-tag release flow, owner setup and recovery.
- **Tag-triggered release workflow** (`.github/workflows/release.yml`) with `tools/release/check-tag.sh`, `changelog-excerpt.sh` and `publish-dist.mjs`: a verified tag builds and validates the dist tree, then publishes one Verified commit, tags and a GitHub Release to the distribution repo through the GitHub API.
- **`stack-registry-job-board` eval** (`evals/stack-registry-job-board/`): runs the `fix-bug` workflow on the job-board `api/` + `web/` artifacts and checks that Detect reports a split Laravel + Next.js workspace, that no specialist falls back to the default agent, that a Laravel or Next.js specialist completes, and that unreachable gates are not reported as passed. It needs `--allow-tools Workflow` (see `docs/evals.md`).

## [2.0.1] - 2026-10-20

### Changed

- **Stop hook decides on evidence, not on pending work.** It blocks only when the final message claims work is complete or verified and the transcript contradicts it. It always allows stopping on a re-check, after answering a question, when the remaining items are offers waiting for the user, or when work is delegated to background agents or workflows, and it never asks Claude to restate its answer. Re-running the installer replaces the old wording instead of adding a second prompt.

### Added

- **Gate-weakening guard** (`scripts/gate-guard.sh`, PostToolUse Write|Edit): warns, without blocking, when an edit adds `@ts-ignore`/`@ts-expect-error`, `eslint-disable`, `@phpstan-ignore`, skipped or focused tests, static-analysis baseline entries, or coverage-threshold changes, and asks Claude to fix the cause or get explicit consent.
- **Lesson nudge** (`scripts/lesson-nudge.sh`, Stop): when a user correction, a CHANGES_REQUIRED/BLOCKED verdict, a NOT-RESOLVED fix, or a fix-bug Prevention item appears, records a candidate in `.ai/session/lessons.jsonl` and suggests `/learn`. Pending candidates survive compaction (`pre-compact-save.sh`, `post-compact-context.sh`), and `/learn` offers them and marks them captured or dismissed.

### Fixed

- `post-compact-context.sh` exited with an error (and re-injected nothing) when `.ai/session/` existed without a spec state file.

## [2.0.0] - 2026-10-18

The framework becomes **SDD Kit for Laravel + Next.js**: a spec-driven toolkit with a single entry point, `/sdd`. Commands are now skills with flat names, the agent roster is merged and slimmed, operations/iOS/Drupal/design move to optional add-on plugins, and the knowledge graph is retired in favour of Claude Code's built-in memory. `install.sh` becomes the only install path and upgrades in place, removing what 2.0 no longer ships. See [Migrating from 1.x](#migrating-from-1x) before upgrading.

### Breaking changes

- **Plugin renamed `claude-laravel-nextjs` → `sdd-kit`.** Plugin names starting with `claude-` are reserved and fail `claude plugin validate`. In plugin mode skills are namespaced `/sdd-kit:<skill>`; add-ons are `sdd-kit-ops`, `sdd-kit-ios`, `sdd-kit-drupal`, `sdd-kit-design`; the marketplace and build archives follow the new names.
- **Commands are skills.** Namespaced commands (`/upstream:…`, `/quality:…`, `/workflow:…`) become flat skill names; several were renamed and the workflow front doors fold into `/sdd`. The old names remain for this release only, as manual-only redirect stubs.
- **Agents merged or moved.** Several agents were folded into others, removed, or moved to add-on plugins. Anything that spawns them by name must be updated.
- **Knowledge graph retired.** The KG MCP server, its agents, hook, command, templates, and `knowledge-graph.jsonl` are gone. Memory is Claude Code auto memory plus agent memory (`memory: project`).
- **Ops, iOS, Drupal, and design are opt-in add-ons.** `/deploy`, `/rollback`, `/feature-flag`, `/health-check`, `/incident`, the ops agents, the iOS and Drupal skills, and `/design-ui` are no longer in core. Install them with `--with=…` or from the marketplace.
- **New spec folder naming.** New specs are `.ai/specs/spec-<TICKET>-<slug>/` or `.ai/specs/spec-<YYYYMMDD-HHMM>-<slug>/` instead of `<id>-<date>-<slug>`. Numeric 1.x ids still resolve.
- **MCP defaults trimmed.** The generated `.mcp.json` ships only `context7` and Playwright MCP; other servers are opt-in (see Changed).

### Added

- **Playwright MCP built in.** `@playwright/mcp` (pinned, headless, isolated profile) ships in the plugin and every generated `.mcp.json`. All six workflows give their Reproduce, Visual, and Acceptance steps the same browser instructions through the shared registry: Playwright MCP first, Claude in Chrome as a fallback, and an explicit "not run" when no browser is available. Web stacks list Playwright as a quality gate, and `ship-feature` turns the acceptance walk into a Playwright regression test.
- **Worked example: Hireboard** (`docs/examples/job-board/`): a 12-chapter, from-scratch Laravel 12 API + Next.js 15 job board built with the kit, exercising every `/sdd` route; artifacts include specs, an ADR, and code that was compiled and tested in freshly scaffolded apps (57 Pest tests, Next.js production build).
- **Interactive guide** (`docs/guide/`): three offline HTML variants — terminal, field guide, flow map — rendered from hand-written how-to data, a catalog generated from frontmatter, and example data generated from the worked example by `tools/gen-guide-example.mjs` (`verify.sh` keeps both current). It includes a primer for people new to Claude Code, the "after `/sdd`" command set (continue, check, finish), an interactive Hireboard walkthrough, and a spec-board view of the example's specs with a static export (`docs/guide/example-board.html`).
- **Guide example walkthrough and spec board views:** every guide variant steps through the twelve Hireboard chapters (route, commands, and specs per chapter, with deep links) and shows the example's specs as a spec board with status columns, approval details, open questions, and acceptance-criteria traceability per spec (the `hireboard`, `chapter`, and `board` commands in the terminal variant; the Example and Spec board sections in the field guide and flow map). Both views read `docs/guide/example-data.js`, generated from the example's artifacts, and work offline.
- **npx launcher** (`package.json`, `cli/`): `npx github:stasmarkov/sdd-kit spec-board` runs the spec board straight from GitHub, without Claude Code or a clone (`--serve`, `--out <file>`, `--json`, spec folders as arguments; `#v2.0.0` pins a release). The same launcher runs the installer (`... install --project`, every `install.sh` flag) and opens the guide (`... guide`, or `... guide board` for the example board). It needs Node 18+; the package is not published to npm.
- **`LICENSE`** file (MIT), which the manifests already declared.
- **`/sdd <ticket-id | description>` — single entry point for spec-driven work** (`src/skills/sdd/`). Classifies the request and routes it: trivial → `/simple-task`, bug → `fix-bug` workflow, decision → `tech-research` workflow (ADR), feature → `/write-spec` → human approval → `ship-feature`, shipped code → `qa-and-docs`, new app → `greenfield-build`. It confirms the route, collects every workflow input up front, records approval in the spec, offers (never silently) to post the spec link to the ticket, and never builds an unapproved spec.
- **Optional add-on plugins** under `src/plugins/<name>/`, each with its own manifest and marketplace entry: `sdd-kit-ops` (deploy, rollback, feature flags, health checks, incidents, and the ops agents including the new `ops-analyst`), `sdd-kit-ios` (`ios-native` and `swift-testing` skills, `ios-mobile-dev` agent; SwiftUI code templates live in `ios-native/assets/templates`), `sdd-kit-drupal` (`drupal-11` skill), `sdd-kit-design` (`/design-ui`, `ui-ux-advisor`). Marketplace: `.claude-plugin/marketplace.json`; guides: `docs/plugin-mode.md`, `docs/team-marketplace.md`.
- **Data-driven stack registry** (`src/workflows/lib/stacks.js`), inlined into all six workflows between registry markers. The schema `stack` enum, specialist-agent map, Detect catalog, and debug scan derive from it; iOS/Swift is the first stack added this way. `verify.sh` fails when an inlined copy drifts.
- **Model tiers with explicit effort.** Workflow phases name a `deep` / `standard` / `light` tier; `MODEL_TIERS` in the registry maps each tier to a model and an effort level, and every `agent()` call receives both explicitly. Teams pin full model IDs in the map or per run via `args.models`. Guidance lives in `docs/effort-guidelines.md`.
- **Spec system upgrades** (`src/templates/specs/specification-system.md`):
  - IDs come from the ticket key or a timestamp and are created atomically (never "highest + 1"); references resolve by folder, number, ticket key, or timestamp and list candidates when ambiguous.
  - `spec-lite.md` frontmatter: `id`, `title`, `type`, `size`, `priority`, `status`, `ticket`, `stakeholders`, `approved_by`, `approved_at`, `created`, `stacks`.
  - New sections: Must NOT change, EARS / Given-When-Then acceptance criteria with a traceability table, Boundaries (Always / Ask first / Never), Open questions.
  - Proportionality: XS gets no spec, S gets spec-lite + tasks, M/L the full set. A fresh-context clarity gate lists hidden assumptions; a spec is ready only when they are resolved.
- **`ship-feature` Converge phase** — audits code against the spec, appends gap tasks, and rebuilds (at most two audits). The pipeline is now Detect → Investigate → Spec → Build → Gates → Converge → Visual → Review → Acceptance → Docs → TestPlan → Report, and it refuses draft specs.
- **`fix-bug` must-not-change guards** — protected behaviours are covered by tests the fix may not edit.
- **`/deep-review --depth=quick|standard|adversarial`**, with references for both review styles.
- **Third-party manifest** (`src/settings/third-party.json`, `docs/third-party.md`): recommended skills and plugins with source, license, pinned commit, and risk notes. `install.sh --third-party` (or `install-third-party.sh`) installs only pinned entries with the upstream LICENSE; unlicensed entries are listed but never installed, and plugins are printed as commands rather than auto-installed. `verify.sh` enforces pins and forbids vendoring.
- **Project templates:** `src/templates/AGENTS.template.md` (cross-tool core instructions, imported by `CLAUDE.template.md`), path-scoped `.claude/rules/` templates (`src/templates/rules/`: tests, migrations, API controllers, frontend pages, services/DTOs), and a multi-repo workspace template and guide (`src/templates/multi-repo/CLAUDE.md`, `docs/multi-repo.md`).
- **Evals** (`evals/`, `docs/evals.md`) for `claude plugin eval`: write-spec EARS criteria, a seeded off-by-one fix, planted review defects, `/sdd` routing, and answer-first Q&A without creating a spec.
- **Contract-sync checker** template (`src/templates/contract-sync/`): compares Laravel routes against a BFF registry or OpenAPI document.
- **Spec-aware status line** (`scripts/statusline.sh`) and a **stakeholder output style** (`src/output-styles/stakeholder.md`), shipped in the plugin and set up by file-copy installs.
- **Generated indexes:** `docs/reference/skills.md`, `docs/reference/agents.md`, and the guide catalog are produced by `tools/gen-indexes.py`, which also validates frontmatter keys; `verify.sh` fails when they are stale.
- **`/product-brief`** (upstream): turns an idea or raw feedback into `product-brief.md` (problem, users and roles, MVP scope, non-goals, numbered draft business rules `BR-nn`, success metrics, open questions) and a dependency-ordered `backlog.md` of vertical slices (`SL-nn`, sized XS–L, citing BR ids, each ending in a ready `/sdd` call). `--revise` edits in place without renumbering; `--intake` folds feedback into the backlog without reordering approved slices. `/sdd`'s new-app route offers it first, `greenfield-build` reads it as the constitution, and `/spec-board` shows its slices.
- **`nextjs-testing`** (frameworks, background knowledge): Vitest + React Testing Library, MSW mocks built from the Laravel response envelope, Server Action and Route Handler tests, and Playwright journeys against a seeded Laravel e2e database; tests are named after AC ids for traceability. Preloaded by `test-writer`, auto-activated on `*.test.ts(x)` and `e2e/*.spec.ts`.
- **`/fix-ci`** (execution): reads the failing CI job (`gh pr checks`, `gh run view --log-failed`) or local output, maps the step to its gate, reproduces it with the lockfile's package manager, applies the minimal fix, and re-runs the gates. Never pushes; suppressions, skips, baselines, and lowered thresholds need explicit confirmation. A test that shows wrong behaviour goes to the `/sdd` bug route.
- **`/learn`** (workflow): turns one mistake into the cheapest durable guard for its class (regression or architecture test, PHPStan/ESLint rule, path-scoped rule line, or a CLAUDE.md GOTCHA/INV entry), deduped against what exists, shown as a diff, and written only after approval. Fed by fix-bug's Prevention section, recurring `/deep-review` findings, `/fix-ci`, and incident postmortems.
- **`/open-pr`** (release): one spec-traced PR per changed repo, backend first and cross-linked; checks spec status, gates, and the deep-review verdict, builds the body from the spec (acceptance criteria mapped to tests, Must-NOT-change guards, manual test plan, ADR link), uses a conventional-commit title and `feature|fix/<ticket>-<slug>` branches, and shows the push and `gh pr create` commands before running them. `ship-feature`, `fix-bug`, `/execute-task`, and `/deep-review` hand off to it.
- `/framework-doctor` checks that hooks are wired in `settings.json` and actually fire (it pipes a harmless payload into `block-dangerous.sh`), plus flat skills, manifest drift, workflow name collisions, settings leftovers, permission-rule sprawl, and memory contradictions.

### Changed

- **`install.sh` is the single install path:** `./install.sh [--project|--user] [--minimal|--full] [--with=ops,ios,drupal,design] [--third-party] [--dry-run] [--yes]`. It stages the tree, shows added / updated / removed files (`--dry-run` writes nothing), merges into `.claude/` without touching files it does not own, records what it installed in `.framework-manifest`, removes files 2.0 no longer ships (including a retired-path list for 1.x upgrades), and keeps only the latest backup in `.claude/.framework-backups/`. Project installs also create `CLAUDE.md`, `AGENTS.md`, and `.claude/rules/` from templates when absent, and both modes set the spec-aware status line when none is configured.
- **`build.sh`** produces a self-extracting installer that bundles the sources and runs `install.sh`, plus one plugin archive per plugin (`sdd-kit-plugin-<version>.tar.gz`, `sdd-kit-<addon>-plugin-<version>.tar.gz`). `dist/` is not committed; release artifacts belong on GitHub Releases.
- **Skills use official frontmatter only** (custom keys under `metadata:`), `Agent` replaces `Task` in tool lists, and side-effect skills (`migrate-db`, `upgrade-deps`, `deploy`, `rollback`, `feature-flag`, `sync-obsidian`) set `disable-model-invocation`.
- **Agents slimmed:** every agent is at most 250 lines (`verify.sh` enforces it); long examples moved to skill references or were dropped as duplicates. Codebase-specific agents use `memory: project`. `api-architect` and `requirements-analyst` run as subagents and never ask the user: they return open questions, each with the assumption they used.
- **`CLAUDE.template.md`** stays under 200 lines and imports `@AGENTS.md`.
- **MCP:** the generated `.mcp.json` ships `context7` and Playwright MCP (pinned `@playwright/mcp`, `--headless --isolated`) and is merged into an existing file instead of overwriting it; user installs print both `claude mcp add --scope user` commands instead of writing `~/.mcp.json`. `src/mcp-configs/development.json` lists optional servers (PhpStorm SSE, Serena, laravel-boost, GitHub over HTTP, DDEV, Obsidian, sequential-thinking) and uses `${VAR}` instead of `${env:VAR}`. Browser steps use Playwright MCP, with Claude in Chrome as the fallback; browsermcp is removed.
- **Headless review pipeline** (`scripts/review/review.sh`) builds its `claude -p` flags in one helper: per-call tool allowlists, `--permission-mode dontAsk`, `--strict-mcp-config`, `--no-session-persistence`, `--max-budget-usd` (`REVIEW_MAX_BUDGET_USD`), and `--bare` when `ANTHROPIC_API_KEY` is set.
- `/execute-task --auto-continue` points to the built-in `/goal` for "keep going until the spec is done".
- `verify.sh` validates frontmatter, generated indexes, registry sync, hooks drift between `hooks/hooks.json` and `settings.template.json`, manifest versions across all plugins, and the third-party manifest.
- **README and docs rewritten for newcomers.** The README starts with what the repo contains and a "New to Claude Code? Start here" path from installing Claude Code to the first `/sdd` and presents the everyday commands as `/sdd` plus a short "after `/sdd`" set: `/execute-task --continue`, `/deep-review`, `/run-tests`, `/progress`, `/investigate`, `/open-pr`, `/learn`, `/spec-board`. `GETTING-STARTED.md` gains a "New to Claude Code?" section and an "After /sdd" section; `INSTALLATION.md` covers npx, the Playwright browser requirement, and the 1.x renames; plugin, multi-repo, third-party, evals, review-pipeline, and contributing docs were brought up to date, and duplicate docs (`scripts/review/USAGE.md`, `docs/talk/slides-prompts.md`) were folded in or removed. This release targets Laravel + Next.js; other stacks and an install-time stack prompt are on the roadmap.
- **Talk updates** (`docs/talk/`): the article, slides, and demo script reflect 2.0: pruned and merged components, Playwright MCP as a default server, the spec board (new article section and slide, optional demo), the "after `/sdd`" command set, workflow phase lists including Detect and Report, and a Try It section. The demo script rebuilds the Hireboard example from its artifacts and puts its HIRE-9 bug back for the bug-fix demo; the demos are recorded and played back.
- `docs/effort-guidelines.md` replaces its hardcoded model/price table with links and documents aliases vs. full-ID pinning.
- **Stack registry: Next.js gates and package managers.** Next.js gates are ESLint, `tsc`, `next build`, Vitest and Playwright; Detect records the package manager from the lockfile (pnpm, yarn, bun, npm) and gate commands use it instead of hardcoded `npm`/`npx`. `verification-gates` matches the registry and adds the ESLint and build gates.
- **`code-quality` is the single gate runner** (absorbs `test-runner`): it runs every applicable gate per repo, auto-fixes formatter-class issues only, never weakens a gate, and has a cleanup mode that reports dead code with evidence. `/execute-task` uses it for its one verification step (or runs `verification-gates` inline when the agent is not installed) and ends with `/deep-review`, then `/open-pr`.
- **`ship-feature`:** contract-sync runs as a gate when split repos have it installed; browser acceptance writes and runs an `e2e/<spec>.spec.ts` Playwright test traced to AC ids (`args.e2e`, default on with a `playwright.config.*`); the report is saved to `.ai/reports/ship-<spec>-<timestamp>.md` in the spec's repo (`reportPath`) and ends with `Next: /open-pr --spec=<id> --report=<reportPath>`, so `/open-pr` reuses its gate results and verdict; quality attributes (`NFR-n`) are built against, audited in Converge, and checked in Acceptance like ACs; a `type: refactor` spec builds green-first (characterization tests pass on today's code, no RED step).
- **`fix-bug`:** a slowness report is reproduced as a measured baseline and target; the report adds a Prevention section (bug class and the guard that would catch it, proposed only), is saved to `.ai/reports/fix-<ticket or slug>-<timestamp>.md` (`reportPath`), and hands off to `/open-pr --report=<reportPath>` and `/learn`.
- **`greenfield-build`:** reads `product-brief.md` as its constitution (`args.brief`), decides architecture with `api-architect`, scaffolds working gate tooling (Pest, Larastan, Pint; ESLint, tsc, Vitest, `next build`, Playwright) plus contract-sync for split repos and stops if an applicable gate cannot run (returning the architecture, first slice, and a ship-feature call to finish it), adds CI through `devops-engineer`, and appends the next slices to `backlog.md`.
- **`/sdd`:** one trivial threshold (about three files, as in `write-spec` XS); red CI goes to `/fix-ci`; the new-app route offers `/product-brief` first; hand-offs list `/open-pr` and `/learn`. The routing guide gains a lifecycle table ("Beyond the six routes").
- **`/spec-board`** adds a Backlog column fed from `backlog.md`; **`/progress`** is rebuilt on data that exists (tasks, spec frontmatter, session state, git) and gains `--health`; **`/write-docs`** gains `--import` and `--audit` and writes to the paths `CLAUDE.md` loads; **`/changelog --release <version>`** checks release readiness, suggests the semver bump, and proposes the tag (now user-invoked only).
- **Product brief drives the specs:** `write-spec`, `create-spec`, and `ship-feature` read `product-brief.md` (current folder or its parent), cite the slice's BR ids in the spec (`slice`, `brs` frontmatter; `AC-n (BR-nn)`), carry draft rules as unchecked assumptions so the spec cannot be approved unvalidated, and move the backlog slice to `specced`; ship-feature and `/execute-task` mark it `shipped` with the spec.
- **`write-spec`:** `--type=refactor` (must-not-change is the contract, characterization tests first and green, which `/execute-task` and ship-feature honor; `/sdd` routes behavior-preserving refactors here), an optional Quality attributes section (`NFR-n`: authorization per role, p95 budget, WCAG level, personal data) traced like ACs in tasks.md, `/execute-task`, ship-feature, `/spec-board`, and `/open-pr`, and an optional Rollout section (flag, deploy order, rollback) required for L specs, migrations, and public API contract changes.
- **`--minimal` covers the main path:** it adds `product-brief`, `deep-review`, `nextjs-frontend-dev`, `requirements-analyst`, `adversarial-reviewer`, `security-auditor`, and the stack skills these agents preload, so every hand-off from `/sdd` to `/open-pr` resolves.
- **Docs and rules:** `/run-tests --frontend` (Vitest) and `--e2e` (Playwright, one E2E convention: `playwright.config` `webServer` and `e2e/db.setup.ts` own an isolated `APP_ENV=e2e` environment); `/security-scan --dependencies` is the one read-only dependency audit (advisories, outdated, unused) behind `/progress --health`, `/changelog --release`, and `/upgrade-deps --audit-only`; `verification-gates` owns the package-manager rule the other skills point to; `test-writer` covers Vitest and Playwright and names RED tests with AC ids; Server Actions and Route Handlers must re-check the session and role (`frontend-pages` rule, `/security-scan`); one money rule (integer minor units plus a currency column) in `schema-first` and `laravel-migration-coordinator`; `design-schema` writes `docs/schemas/{table}.md`; `generate` points at the skill asset templates with `App\Services` / `App\DTOs` / `App\Repositories`; `observability` adds request-id correlation from Next.js to Laravel; `/incident` uses the postmortem and runbook templates and hands off to `/sdd` and `/learn`.

### Removed

- **Knowledge graph:** the KG MCP server from default configs, `knowledge-graph-manager` and `learning-extractor` agents, the `kg-capture` hook, `/workflow:update-knowledge-graph`, KG templates and guides, and `init-knowledge-graph.js`.
- **Agents:** `api-dev`, `integration-dev`, `database-dev`, `monitor`, `log-analyst`, `support-analyst`, `code-reviewer` (merged or removed; see the migration table).
- **Workflow front-door commands** (`/execution:ship-feature`, `/execution:fix-bug`, `/quality:qa-and-docs`, `/upstream:tech-research`, `/execution:greenfield-build`): use `/sdd`, or run the workflow directly by name.
- Unknown plugin manifest fields: `components` in `plugin.json` and `recommended` in `marketplace.json` (ignored at load). Discovery uses the root symlinks; recommended plugins moved to the third-party manifest.
- **Duplicated, superseded, or vendored components** (content worth keeping was merged into the replacement first):

  | Removed | Replacement |
  |---------|-------------|
  | `kanban` skill (`.ai/kanban.json`) | `/spec-board`, which now has a Backlog column fed from `backlog.md` |
  | `project-status` skill | `/progress --health` (delegates to `/lint`, `/run-tests`, `/security-scan --dependencies`) |
  | `getting-started` skill | `src/docs/GETTING-STARTED.md` and `/framework-doctor` |
  | `add-context` skill | `/write-docs --import <file\|url>` |
  | `analyze-docs` skill | `/write-docs --audit` |
  | `obsidian-sync` skill | `/sync-obsidian` (verified content only) |
  | `stripe-best-practices`, `upgrade-stripe`, `stripe-projects` skills | Stripe's own published skills (`github.com/stripe/ai`, MIT): `install.sh --third-party` installs `stripe-best-practices` and `upgrade-stripe` from a pinned commit; `stripe-projects` is a manual install (`docs/third-party.md`) |
  | `skill-creator` skill | Anthropic's `skill-creator` plugin, listed in the third-party manifest |
  | `prompt-engineering-patterns` skill | None (outside the kit's scope) |
  | `intake-processor` agent | `requirements-analyst` (clarity score, question rules) and `/product-brief --intake` |
  | `pattern-discoverer` agent | `code-explorer` (feature-completeness checklist) |
  | `context-fetcher` agent | None (a subagent cannot see the main context) |
  | `dependency-analyzer` agent | `/product-brief` (slice ordering, blockers), `/upgrade-deps`, `/security-scan`, `code-explorer` |
  | `tech-researcher` agent | `tech-research` workflow and `/investigate` |
  | `system-architect` agent | `api-architect` (with `architecture-patterns/references/technology-selection.md`) |
  | `test-runner` agent | `code-quality` (single gate runner) and `/run-tests` |
  | `git-workflow` agent | `/open-pr` (branch, commit, and PR body conventions) |
  | `release-manager` agent (ops add-on) | `/changelog --release <version>`, then `/deploy` |
  | `src/templates/code/` | Identical copies live in `laravel-12/assets/templates`, `nextjs-15/assets/templates`, and `laravel-12/references/module-scaffolding.md` |
  | `src/templates/context/workflow.template.md` | None: nothing generated `docs/context/workflow.md` any more; the Golden Triangle is business rules, architecture, and API contracts |
  | `src/plugins/ios/templates/` | Identical copies in `ios-native/assets/templates` |
  | Unused spec templates (`feature`, `epic`, `user-story`, `requirements`, `code-review-checklist`, `execute-task-workflow`) | `write-spec` templates (NFR table now in spec-lite), `product-brief` assets, `specification-system.md`; `feature-flag-doc` moved to the ops `feature-flag` skill |

### Fixed

- **Hooks now install in file-copy mode.** `install.sh` and the built installer merge the framework hooks into an existing `settings.json` (backed up first) instead of skipping it, preserving permissions and user-defined hooks. Re-running is idempotent, and the retired `kg-capture` hook is stripped. Shared logic lives in `src/scripts/install-hooks.sh` (requires `jq`).
- `settings.template.json` carried only 8 of 17 hooks; it now mirrors `hooks/hooks.json`, and `verify.sh` fails the build if they drift.
- User-level installs point hook commands at `$HOME/.claude/scripts/` (was `$CLAUDE_PROJECT_DIR/.claude/scripts/`, which does not exist in most projects).
- Project installs carry `settings.json` / `settings.local.json` forward from the backed-up `.claude/`.
- The built installer now copies hook scripts into `.claude/scripts/`.
- `--minimal` install crashed on a moved agent template path.
- `block-dangerous.sh` silently allowed `rm -rf /` on macOS (grep rejected an empty regex alternative) and over-blocked any `rm` of an absolute path on GNU grep.
- Plugin hook commands quote `"${CLAUDE_PLUGIN_ROOT}"`, so install paths containing spaces work.
- `/framework-doctor` looked at `settings/settings.json`, a file Claude Code never reads.
- Project installs create `AGENTS.md`, which `CLAUDE.template.md` imports.
- The Notification hook read its message from arguments, so it always showed generic text; it now reads Claude Code's stdin JSON and passes text to AppleScript as arguments (quotes in messages no longer break it).
- The agent and skill indexes moved to `docs/reference/`: inside `agents/`, Claude Code parsed the index as an agent definition without frontmatter. Upgrades remove the old `agents/all-agents.md`.
- The core plugin ships its output styles (root `output-styles/`), and every built plugin archive passes `claude plugin validate` without warnings.
- **Plugin mode exposed none of the skills.** Claude Code discovers skills one level deep, and the source kept them in category folders, so plugin users saw only the workflows (this also affected 1.x plugin releases). Skills and agents are now flat (`src/skills/<name>/`, `src/agents/<name>.md`, categories in `src/categories.json`), and upgrades remove the old nested agent files.
- Workflows resolve specialist agents in both install modes: bare names (file copy), then `sdd-kit:<name>` (plugin), then the default agent.
- `claude --plugin-dir <checkout>` now finds the workflows through a root `workflows` symlink, matching the built plugin archive.
- Repository URLs point at the correct GitHub owner (manifests and docs had a mistyped owner).

### Migrating from 1.x

#### Commands

Old namespaced commands still work in 2.0 as manual-only redirect stubs (`src/commands/**`). **The stubs are removed in the next minor release**; update scripts, docs, and habits now. Full list of current skills: [`docs/reference/skills.md`](docs/reference/skills.md). In plugin mode, prefix with the plugin name (`/sdd-kit:write-spec`, `/sdd-kit-ops:deploy`).

| 1.x | 2.0 |
|-----|-----|
| `/upstream:create-spec` | `/write-spec` |
| `/upstream:research-spec` | `/write-spec --background` (runs the `create-spec` workflow) |
| `/upstream:tech-research` | `/sdd` (or `/tech-research` directly) |
| `/execution:ship-feature` | `/sdd` (or `/ship-feature` directly) |
| `/execution:fix-bug` | `/sdd` (or `/fix-bug` directly) |
| `/execution:greenfield-build` | `/sdd` (or `/greenfield-build` directly) |
| `/quality:qa-and-docs` | `/sdd` (or `/qa-and-docs` directly) |
| `/quality:code-review` | `/deep-review --depth=standard` |
| `/quality:deep-review` | `/deep-review` |
| `/quality:test` | `/run-tests` |
| `/workflow:status` | `/progress --health` |
| `/workflow:doctor` | `/framework-doctor` |
| `/workflow:update-knowledge-graph` | Removed (knowledge graph retired) |
| `/execution:execute-task`, `/execution:simple-task`, `/execution:generate`, `/execution:migrate-db` | `/execute-task`, `/simple-task`, `/generate`, `/migrate-db` |
| `/discovery:investigate` | `/investigate` |
| `/discovery:analyze-docs` | `/write-docs --audit` |
| `/design:design-api`, `/design:design-schema` | `/design-api`, `/design-schema` |
| `/design:design-ui` | `/design-ui` (design add-on) |
| `/quality:grade`, `/quality:lint`, `/quality:security-scan`, `/quality:upgrade-deps` | `/grade`, `/lint`, `/security-scan`, `/upgrade-deps` |
| `/release:changelog` | `/changelog` |
| `/release:deploy`, `/release:rollback`, `/release:feature-flag` | `/deploy`, `/rollback`, `/feature-flag` (ops add-on) |
| `/operations:health-check`, `/operations:incident` | `/health-check`, `/incident` (ops add-on) |
| `/workflow:progress`, `/workflow:sync-obsidian`, `/workflow:write-docs` | `/progress`, `/sync-obsidian`, `/write-docs` |
| `/workflow:add-context` | `/write-docs --import` |
| `/workflow:getting-started` | `/framework-doctor`, then `GETTING-STARTED.md` |
| `/workflow:kanban` | `/spec-board` |

#### Skills

Skills and templates that a 1.x release shipped and 2.0 removes (details in [Removed](#removed), which also lists components added and removed again during the 2.0 cycle):

| 1.x | 2.0 |
|-----|-----|
| `obsidian-sync` | `/sync-obsidian` |
| `stripe-best-practices`, `upgrade-stripe`, `stripe-projects` | Stripe's published skills: `install.sh --project --third-party` installs `stripe-best-practices` and `upgrade-stripe` (pinned in `src/settings/third-party.json`); `stripe-projects` is installed by hand (`docs/third-party.md`) |
| `skill-creator` | Anthropic's `skill-creator` plugin (third-party manifest) |
| `prompt-engineering-patterns` | Removed (outside the kit's scope) |
| `src/templates/code/*` | `laravel-12/assets/templates/`, `nextjs-15/assets/templates/`, used by `/generate` |
| `src/templates/specs/{feature,epic,user-story,requirements,code-review-checklist}.template.md`, `execute-task-workflow.md` | `write-spec` templates, `product-brief` assets, `specification-system.md` |
| `src/templates/specs/feature-flag-doc.template.md` | `feature-flag/references/flag-doc.template.md` (ops add-on) |
| `src/templates/context/workflow.template.md` | None: the Golden Triangle is business rules, architecture, and API contracts (`templates/context/golden-triangle.md`); the process lives in `/sdd` and `AGENTS.md` |
| `src/templates/commands/_templates/command.template.md` | `src/templates/skills/_templates/` (commands became skills) |
| `src/templates/knowledge-graph/*` | Removed (knowledge graph retired) |
| `drupal-11` (core in 1.x) | `drupal-11` in the drupal add-on (`--with=drupal`) |

#### Agents

Full list of current agents: [`docs/reference/agents.md`](docs/reference/agents.md).

| 1.x | 2.0 |
|-----|-----|
| `api-dev` | `laravel-backend-dev` |
| `integration-dev` | `laravel-backend-dev` |
| `database-dev` | `database-designer` |
| `monitor`, `log-analyst`, `support-analyst` | `ops-analyst` (ops add-on) |
| `code-reviewer` | Removed; `/deep-review` uses `adversarial-reviewer` |
| `deployment-specialist`, `rollback-specialist`, `incident-responder` | Same names, ops add-on |
| `release-manager` | `/changelog --release <version>`, then `/deploy` (ops add-on) |
| `intake-processor` | `requirements-analyst`, `/product-brief --intake` |
| `pattern-discoverer` | `code-explorer` |
| `system-architect` | `api-architect` |
| `test-runner` | `code-quality` |
| `git-workflow` | `/open-pr` |
| `tech-researcher` | `tech-research` workflow, `/investigate` |
| `context-fetcher` | Removed (a subagent cannot see the main context) |
| `dependency-analyzer` | `/product-brief` (slice ordering, blockers), `/upgrade-deps`, `/security-scan`, `code-explorer` |
| `ui-ux-advisor` | Same name, design add-on |
| `knowledge-graph-manager`, `learning-extractor` | Removed (knowledge graph retired) |

#### Plugin rename

The plugin is now `sdd-kit` (was `claude-laravel-nextjs`) because names starting with `claude-` are reserved and fail `claude plugin validate`. Uninstall the old plugin, then install under the new name:

```bash
/plugin marketplace add stasmarkov/sdd-kit
/plugin install sdd-kit@sdd-kit
```

Add-ons install the same way (`sdd-kit-ops@sdd-kit`, …). Skill invocations in plugin mode change from `/claude-laravel-nextjs:…` to `/sdd-kit:…`.

#### Knowledge graph removal

Project memory now lives in Claude Code auto memory and agent memory; nothing needs migrating. Delete locally:

- `.claude/knowledge-graph.jsonl` (or wherever your project kept `knowledge-graph.jsonl`)
- the `knowledge-graph` server entry in your project `.mcp.json` (and in user-level MCP config if you added it there)

#### Imported context and kanban cards

- Files imported by 1.x `/workflow:add-context` under `.claude/context/{business,architecture,workflow}/` are no longer read (their readers, `context-fetcher` and the knowledge graph, are gone). Run `/write-docs --import .claude/context/<dir>/<file> --as=business|architecture|api` for each, then delete the folder. `/framework-doctor` warns while it exists.
- In a 1.x `.ai/kanban.json`, drop DONE / IN_PROGRESS / REVIEW cards that have no spec and migrate only BACKLOG / TODO cards without a spec, by pasting their text into `/product-brief --intake` (it offers to write the brief first when none exists). Then delete the file.

#### How to upgrade

- **File-copy installs:** re-run `./install.sh --project` (or `--user`) from 2.0; add `--dry-run` first to preview. It shows added / updated / removed files, removes retired 1.x files (merged agents, KG scripts, old indexes and shared references), strips the retired `kg-capture` hook from `settings.json` while keeping your own hooks and permissions, and backs up what it replaces in `.claude/.framework-backups/`. Add `--with=ops,ios,drupal,design` for the add-ons you used.
- **Plugin installs:** reinstall under the new name (see [Plugin rename](#plugin-rename)).
- Existing specs keep working; numeric ids still resolve. New specs use the ticket key or timestamp naming.
- Redirect stubs for the old namespaced commands disappear in the next minor release.

## [1.10.0] - 2026-06-12

### Added

- **Four new background workflows**, grounded in a verified survey of how leading agentic coding assistants (Devin, Cursor, Copilot, Codex, Claude Code, Aider, OpenHands, Cline/Roo, Jules/Antigravity, Factory/Amp) and patterns (spec-driven dev, plan-act-verify/Reflexion, TDD-as-oracle, multi-agent orchestration, long-horizon harness, doc/QA generation) structure building work. The research report is in `research/agentic-flow-research-2026-06-12.md`.
  - **`fix-bug`** (`/execution:fix-bug`) — Detect → Reproduce → RootCause (3-vote adversarial verify) → failing RegressionTest (committed, immutable) → minimal Fix → Gates → Acceptance that the ORIGINAL report resolves end-to-end. Returns FIXED / NOT-RESOLVED / NEEDS-INFO. Deliberately tighter than `ship-feature` (Agentless cost lesson).
  - **`qa-and-docs`** (`/quality:qa-and-docs`) — Detect → Index (bottom-up) → Criteria → QAPlan ∥ Docs → Grade. Generates a traceable QA/test plan and user/dev docs from already-shipped code, each claim linked to real code + an acceptance criterion; a Verifier (`outcomes-grader`) scores completeness/helpfulness/truthfulness and gates on coverage + phantom links.
  - **`tech-research`** (`/upstream:tech-research`) — Detect → Frame (weighted criteria) → Research (per-option sourced web ∥ codebase fit) → Verify (drop unsourced claims) → Decide → write an ADR. For fork-in-the-road technology decisions; surfaces disagreement and open questions for human sign-off.
  - **`greenfield-build`** (`/execution:greenfield-build`) — Detect (refuses a tracked tree unless `--force`) → Constitution (load conventions/skills as principles) → Architecture (verified vs constitution) → Scaffold + CI (committed checkpoint) → vertical Slice (TDD) → Gates → Acceptance → Handoff docs. Takes a new project from nothing to a first shippable slice.
- **Front-door commands** for all four, each owning the human-approval gate (clarify + confirm scale) since background workflows cannot pause.

### Changed

- Command count 34 → 38; CLAUDE.md "Built-in workflows" table and the command registry index updated.
- All four new workflows obey the framework authoring rules: pure-literal `meta`, `model:` pinned on every `agent()` call, a `Detect` phase that never hardcodes a stack and supports split repos, `pipeline()` by default, adversarial verification, existing-implementation/broken-link awareness, an Acceptance phase, and a manual test plan / human-facing artifact.

## [1.9.0] - 2026-06-12

### Added

- **Acceptance phase** (`ship-feature`) — after Review, re-walks the ORIGINAL reported scenario end-to-end against the built code. Passing unit tests no longer count as done if the reported problem (a dead link, a 404) still happens; an unresolved acceptance trace skips Docs and forces a non-SHIP recommendation.
- **Existing-implementation detection** — the Investigate (ship-feature) and Research (create-spec) phases now record what already exists for the feature (committed routes/controllers via git history) so the build never rebuilds shipped work; specs skip pieces marked `complete`.
- **User-journey / broken-link tracing** — investigation traces the reported journey end-to-end and flags any target it depends on (route, page, redirect destination, API) that does not resolve; every broken link must map to a task.
- **Manual test plan** — `ship-feature` writes `manual-test.md` to the spec folder (TestPlan phase) and `create-spec` includes it in the persisted spec: copy-paste human QA steps covering the happy path and the originally-reported failing case.
- **Untracked/WIP repo detection** — the Detect phase marks repos with no committed history as unverified deploy targets; building into one forces a non-SHIP recommendation.

### Changed

- `ship-feature` report recommendation now factors in the acceptance trace and repo warnings (not just gates/build/findings).
- `ship-feature.md` and `research-spec.md` command docs updated with the new phases and outputs.

## [1.8.0] - 2026-06-11

### Added

- **Background multi-agent workflows** — `ship-feature` and `create-spec` (`src/workflows/*.js`): deterministic fan-out pipelines that run dozens of subagents in the background.
- **`create-spec` workflow** + `/upstream:research-spec` command — research-driven spec creation: Detect → Classify → Research (codebase ∥ web ∥ docs) → Synthesize → Document. Writes `spec-lite.md`, `tasks.md`, `business-rules.md`, `decisions.md`, `references.md` to `.ai/specs/`; flags inferred rules as "NEEDS HUMAN VALIDATION"; requires source URLs on web findings.
- **`ship-feature` spec persistence + progress tracking** — feature mode persists a real spec to `.ai/specs/` and ticks each task's checkbox in `tasks.md` as it builds; `--spec=<id>` mode executes an already-created spec.
- **Dynamic stack detection** — a `Detect` phase identifies Laravel / Drupal / Next.js per repo and drives gate tooling, specialist agent, and conventions; no framework is hardcoded.
- **Cross-repo (polyrepo) support** — pass `{ repos: { backend, frontend } }` to investigate, build, and gate a Laravel backend repo and a separate Next.js frontend repo; gates run per-repo in parallel.
- **Visual testing phase** — drives the Claude Chrome extension to check theming, layout, responsive breakpoints, and WCAG-AA contrast when UI files change.
- **Adversarial review phase** — 4 dimensions × 3-vote refutation panel; only findings confirmed by a majority survive.

### Changed

- All workflow `agent()` calls pin `model` explicitly (opus for reasoning phases, sonnet for mechanical phases) — fixes subagents silently inheriting the wrong model tier from agent frontmatter.
- Quality gates distinguish `unreachable` (tool exists but cannot run) from `pass`; a partial build or unreachable gate forces a non-SHIP recommendation.
- README, GETTING-STARTED, USAGE-EXAMPLES, CLAUDE.md, and the command index document how to trigger workflows (slash command, plain-English opt-in, direct `Workflow(...)`).

## [1.7.0] - 2026-06-04

Version 1.6.0 was skipped; the version moved from 1.5.0 straight to 1.7.0.

### Added

- **`ship-feature` workflow** (`src/workflows/ship-feature.js`) and `/execution:ship-feature` command: spec → build → quality gates with auto-fix → adversarial review panel.
- `.claude-plugin/marketplace.json` for one-command plugin install, recommending LSP, security-guidance, and PR-review plugins.
- `/quality:grade` command and `outcomes-grader` agent, with review rubrics for APIs, migrations, tests, and UI (`src/templates/reviews/`).
- `/quality:upgrade-deps` command for tiered dependency upgrades.
- Skills: `accessibility`, `observability`, `laravel-migration-coordinator`, `nextjs-performance-profiler`, `stripe-best-practices`, `stripe-projects`, `upgrade-stripe`.
- Hooks: `check-commit-msg`, `token-budget`, `test-first-check`, `prompt-preflight`, `scan-secrets`, `scan-injection`, `session-end`, and `kg-capture` (retired in 2.0).
- Coverage, type-safety, and accessibility gates in the shared verification gates and `ship-feature`.
- `src/docs/INSTALLATION.md`: LSP, sandbox/auto mode, and the plugin-mode subagent constraint (agent `hooks`, `mcpServers`, and `permissionMode` are ignored).

### Changed

- Stack skills gain `paths:` globs so they auto-activate only on matching files.
- Agent model/effort tiering: mechanical agents moved to a cheaper tier with low effort, reasoning agents to high effort.
- Expanded the safe permission allow-list to reduce prompt friction.

### Fixed

- `install.sh` flattens skills into one level so Claude Code discovers them (category nesting hid every skill) and copies `workflows/`.
- `verify.sh` no longer counts `_shared` references as commands.

## [1.5.0] - 2026-03-26

### Added

- **Phase I (Reconcile)** — cross-references AI-generated business rules against existing documentation, produces a human sign-off checklist with contradictions, gaps, and unverifiable claims. Pipeline blocks until human reviews and signs off.
- **Phase J (Doc Validation)** — validates every testable claim in existing docs against actual source code. Three sub-phases: J1 extracts claims, J2 verifies each against code (VALID/OUTDATED/INVALID), J3 rewrites docs with corrections. Produces per-doc health scores in `SUMMARY.md`.
- **Phase K (Doc Generation)** — gap analysis identifies missing business rules, edge cases, and API contracts. Generates new documentation to fill gaps.
- **Phase L (Cleanup)** — applies corrected docs over originals (with backups), archives intermediates into compressed tarball, creates final manifest `README.md`.
- **Rate-limit auto-detection** — pipeline detects Claude usage limits in output, halts cleanly without creating lockfiles for failed items, shows clear resume instructions. No manual lockfile cleanup needed — just re-run after limit resets.
- **Phase I sign-off blocking** — when human sign-off is pending, pipeline shows detailed progress (contradictions X/Y, gaps, unverifiable), lists unsigned contradictions by ID, and exits with clear 3-step instructions.
- `EXISTING_DOCS_PATHS` config — controls which docs Phase J validates (narrow to high-value docs to manage cost)
- `source-path.txt` per validated doc — preserves original file path for Phase L to apply corrections (slug encoding is lossy)
- `scripts/review/USAGE.md` — step-by-step walkthrough with phase-by-phase instructions and doc health score interpretation guide
- 21 knowledge modules (added tailwind-4, architecture-patterns)

### Changed

- Pipeline expanded from 9 phases to 13 phases (0, A, B, C, D, E, I, F, J, K, G, H, L)
- `run_claude()` adds `< /dev/null` to prevent stdin consumption in `while read` loops
- Phase L reconstructs original file paths from `source-path.txt` / `claims.json` instead of lossy slug-to-path conversion
- Phase G truncates cleaned docs context with `|| true` to prevent SIGPIPE exit under `set -o pipefail`
- `scripts/review/README.md` updated with all 13 phases, doc-validation output, updated cost model
- `README.md` updated with 13-phase pipeline description, expanded directory structure, USAGE.md references

### Fixed

- **`except: pass` catching `SystemExit`** — Python JSON validation in Phases J1/J2 used bare `except:` which caught `sys.exit(0)`, causing every valid JSON output to be rejected as "bad JSON". Fixed to `except (ValueError, json.JSONDecodeError):`.
- **Broken pipe in Phase G** — `echo "$cleaned_docs_context" | head -2000` caused SIGPIPE when context exceeded 2000 lines under `set -eo pipefail`. Fixed with `printf ... || true`.
- **Phase L slug-to-path reconstruction** — `sed 's/__/\//g; s/_/./g'` was lossy and failed for paths with hyphens. Now reads `source-path.txt` or `claims.json` document field.
- **`run_claude` stdin consumption** — `claude -p` inside `while read` loops consumed stdin from the loop, causing only the first iteration to process. Fixed with `< /dev/null` redirect.

### Removed

- `scripts/review/validate-docs.sh` — standalone doc validation script, superseded by Phase J in the main pipeline

## [1.4.0] - 2026-03-10

### Added

- **Project Intelligence Pipeline** — autonomous 9-phase codebase review that builds a persistent knowledge base Claude reads at every session start. After one run, you never explain your project again.
  - Phase 0 (Triage): Free static analysis — PHPStan, tsc, npm/composer audit, git hotspots, security pattern scan, complexity grep
  - Phase A (Inventory): Free manifests — routes, jobs, events, emails, frontend API patterns
  - Phase B (Survey): Cheap model survey — file-list only triage, RED/YELLOW/GREEN per chunk, skips 20-40% of chunks
  - Phase C (Review): Deep adversarial review — 13-criteria checklist, assume-buggy stance, file:line evidence required
  - Phase D (Validate): Semi-blind validation — reads code BEFORE report to prevent anchoring bias, CONFIRMED/REJECTED verdicts
  - Phase E (Aggregate): 5 separate doc-writing calls — architecture, business logic, API contracts, background systems, specs
  - Phase F (Spec Check): Each spec verified against live code before it becomes actionable
  - Phase G (Context): Writes ground truth docs that `/quality:deep-review` loads in Phase 1
  - Phase H (Brain): PROJECT-BRAIN.md + CLAUDE.md patch + `.claude/project-context.md` auto-loaded at session start
- **Multi-framework support** — auto-detects and adapts to Laravel, Drupal, Symfony, Django, Rails, Node.js, and generic projects
  - Framework-specific security patterns, route detection, background system discovery, coding standards
  - Smart chunk discovery per framework (modular monolith, DDD layers, Django apps, Rails conventions)
- **Resumable pipeline** — lockfile-based state management, interrupted runs continue from last completed step
- **Review pipeline scripts** (`scripts/review/`):
  - `review.sh` — main orchestrator (2170 lines, all 9 phases, 15+ commands)
  - `review.config.sh` — framework-agnostic configuration template
  - `review-setup.sh` — preflight validation (tools, auth, directories, scope estimate)
- **Pipeline integration with install.sh** — review scripts included in both minimal and full install modes
- **Pipeline documentation** — `scripts/review/README.md` with quick start, cost model, and usage guide

### Changed

- Updated default AI models to the latest Claude model family (opus for review, haiku for survey)
- All bash output uses `printf` and `$'...'` ANSI codes for macOS bash 3.2 compatibility

### Fixed

- Bash 3.2 compatibility: replaced `mapfile`, process substitution in case blocks, empty array handling
- macOS `echo -e` not processing escape sequences — switched to `printf` throughout

## [1.3.0] - 2026-02-15

### Added

- Plugin mode support (`.claude-plugin/plugin.json` manifest)
- Root symlinks for plugin auto-discovery (`commands/`, `agents/`, `skills/`)
- Claude Code lifecycle hooks system (`hooks/hooks.json`)
- Hook scripts: session-start, block-dangerous, lint-check, pre-compact-save
- Self-contained installer builder (`build.sh`)
- Plugin archive builder (`dist/claude-laravel-nextjs-plugin-*.tar.gz`)
- Pre-build validation (`verify.sh`)
- Knowledge modules (skills) with progressive disclosure
- Skill creator tooling (`src/skills/tooling/skill-creator/`)

### Changed

- Framework restructured to support both plugin mode and file-copy mode
- MCP configs use `${CLAUDE_PLUGIN_ROOT}` for plugin mode, `$CLAUDE_PROJECT_DIR` for file-copy
- Settings split: `hooks/hooks.json` (plugin) vs `.claude/settings.json` (file-copy)

## [1.2.0] - 2026-01-20

### Added

- Cross-session state management with delta tracking
- `/workflow:progress` command with visual dashboard
- `/execution:execute-task` with checkpoint resume
- Specification system (`spec-lite.md` + `tasks.md`)
- Golden Triangle context pattern (business rules + architecture + workflow)

## [1.1.0] - 2025-12-15

### Added

- 35 specialized agents covering complete development lifecycle
- 42 custom commands for development workflows
- MCP integrations (knowledge-graph, context7, sequential-thinking)
- Quality gates with configurable thresholds
- Code templates for Laravel and Next.js patterns

## [1.0.0] - 2025-11-01

### Added

- Initial release
- Core agent framework for Laravel + Next.js development
- Basic command structure
- Installation script
