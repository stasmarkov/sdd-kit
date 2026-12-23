# Adopt: launch AI-assisted development on any project

This is the plan a tech lead follows to bring Claude Code and SDD Kit to an existing project, on any stack, one level at a time. Each level has a goal, prerequisites, steps, a "done when" check, and the failure you are most likely to hit. Two running examples show what changes per stack:

- **Laravel**: a Laravel API with Pest, Pint and Larastan, optionally a Next.js frontend, on GitHub. This is the set the kit is built and tested against.
- **Drupal** (early preview): Drupal 10 or 11 on DDEV, with Composer, drush, PHPUnit and PHPStan, often with Jira and Bitbucket. The Drupal path described here needs release 4.1.0 or later, which runs the Drupal gates through DDEV (also for a site below the DDEV project root or on the `docroot/` layout), adds the Drupal specialist agent, rules and hooks, renders pull requests for hosts other than GitHub and links them to Jira tickets. On an older release, upgrade before you pilot Drupal.

Levels 0 to 7 get one team shipping tickets through `/sdd`. Levels 8 to 10 cover more developers and repos, a tracker, and scaling past the pilot.

This page uses bare skill names (`/sdd`), as in file-copy mode. Plugin mode uses the same bare names; `/sdd-kit:sdd` is needed only when another skill of the same name shadows the kit's.

| Level | What you connect | Who |
|-------|------------------|-----|
| [0. Readiness](#level-0-readiness-and-decisions) | People, seats, host, data rules, pilot scope | Tech lead, management |
| [1. Install](#level-1-install-the-kit) | Claude Code, the kit, the stack add-ons | Tech lead first, then every developer |
| [2. Permissions and data](#level-2-permissions-and-the-data-boundary) | Deny rules, sandbox, what is committed | Tech lead |
| [3. Project context](#level-3-project-context) | `CLAUDE.md`, `AGENTS.md`, rules, Golden Triangle | Tech lead, product owner |
| [4. Stack wiring](#level-4-stack-wiring) | Stack manifest, gates, DDEV or Docker wrapper | Tech lead |
| [5. Gates and hooks](#level-5-quality-gates-and-hooks) | Lifecycle hooks, git hooks, CI | Tech lead |
| [6. Browser and MCP](#level-6-browser-and-mcp-servers) | Playwright MCP, context7, optional servers | Every developer |
| [7. Daily workflow](#level-7-the-daily-workflow) | `/sdd` routes, approval, PRs, board | Everyone |
| [8. Team rollout](#level-8-team-rollout-multi-repo-and-upgrades) | More developers, split repos, marketplace, upgrades | Tech lead, platform |
| [9. Expert: Jira and the code host](#level-9-expert-jira-and-the-code-host) | Jira, GitHub vs Bitbucket | Tech lead, Atlassian admin |
| [10. Expert: pilot to scale](#level-10-expert-from-pilot-to-scale) | Review, cadence, cost, lessons | Tech lead, management |

---

## Level 0: Readiness and decisions

**Goal.** Everyone agrees on the tool, the process, what the tool may see, and what the pilot must prove. Nothing is installed yet.

**Prerequisites.** A named tech lead who owns the rollout, and one project to pilot on.

**Steps.**

1. **Pick the host.** Claude Code is the reference host and the only one marked supported. Codex and Cursor are an unverified preview and do not run on Windows: [hosts.md](reference/hosts.md). Pilot on Claude Code.
2. **Get the seats.** Every developer who writes code needs a seat that includes Claude Code. On client work, the client should own the seats so its code stays under its own terms. Compare options on the vendor's [pricing page](https://claude.com/pricing) rather than copying terms into your plan.
3. **Write the data boundary.** One paragraph: the tool may read the repo, the local database with seeded or anonymized data, and tickets the developer can already see. Never production data, dumps, credentials or `.env` contents. Most of this is a team rule: the hooks catch some of it (blocked destructive commands, secrets written to files, warnings on prompts about production data), but nothing stops the tool from reading a file it can see. Level 2 turns the rest into deny rules.
4. **Check model constraints.** Organizations with zero data retention must not opt in to premium models: [effort-guidelines.md, Premium tiers](reference/effort-guidelines.md#premium-tiers-fable--opt-in-only).
5. **Agree the process rule.** Every ticket starts with `/sdd`. A feature needs a spec approved by a named human before any code. Every PR gets a human reviewer, whoever wrote it.
6. **Scope the pilot.** One team, one repo (or one backend and frontend pair), every ticket, for three to five weeks. A pilot on hand-picked tickets proves little.

**Done when.** A one-page decision record names the host, the seat owner, the data boundary, the pilot team and dates, and who approves specs.

**Common failure.** The pilot starts before the data boundary is written, and someone pastes a production dump into a session. **Fix:** nothing is installed until step 3 is signed off.

**Laravel.** The pilot can start on day one. Most of the decision work is levels 0, 2 and 3.

**Drupal.** Start on 4.1.0 or later. Read the [known limits](#known-limits) at the end of this page before you promise anything to a client.

---

## Level 1: Install the kit

**Goal.** The tech lead runs the kit with the right stack add-ons, and the health check passes. Level 8 repeats this for every developer.

**Prerequisites.** Claude Code (`claude --version`), git, jq, Node.js 22 LTS or later, and Google Chrome or Chromium. Without jq the hooks cannot read their input; without a browser, browser checks report "not run". Details: [INSTALLATION, Prerequisites](reference/installation.md#prerequisites).

**Steps.**

1. **Choose a mode.** Plugin mode is updated with `/plugin` and gets its hooks from the plugin. File-copy mode merges the kit into `.claude/`, lets you edit files in place, and is the only mode that creates `CLAUDE.md`, `AGENTS.md` and `.claude/rules/` and stages the git-hook scripts. Either way, every developer runs the same version only once you pin it through a team marketplace (level 8). Comparison: [plugin-mode.md](reference/plugin-mode.md).
2. **Install the core plus your stack add-ons** (commands below). The core names no stack; detection, gates and specialists come from add-ons.
3. **Answer the installer's questions.** Run interactively, `install.sh` asks where to install and which stacks you want. Pressing Enter, or passing `--yes`, takes the stack it detects in the project root and prints `Detected <stack> (<file>)` (a Drupal core path or a `composer.json` requiring `drupal/core`, an Xcode project), else the default `laravel,nextjs`. Detection reads the project root and one level below it; for a project nested deeper pass `--stack` explicitly.
4. **Run the health check** from the project root: `/framework-doctor`. In plugin mode also run `/hooks` and check the kit's hooks are listed, because the doctor skips its hook-firing test there.
5. **Watch the stack hint.** At session start, a one-line hint appears when the project looks like a stack whose add-on is not installed. If you see it, add that add-on.

**Done when.** `/framework-doctor` reports no FAIL, `/hooks` lists the kit's hooks, and `/sdd` autocompletes.

**Common failure.** A project the installer cannot detect (nested more than one level below the repo root, or with no marker or package yet) installed with the defaults gets Laravel and Next.js rules and hooks and no skill for its own stack. **Fix:** `--dry-run` first and read the `Detected` or `default stacks` line; rerun with `--stack=<yours> --prune` to remove what you did not want.

**Laravel.**

```
/plugin marketplace add stasmarkov/sdd-kit
/plugin install sdd-kit-laravel-nextjs@sdd-kit
```

The preset installs the core with the Laravel, Next.js and devenv add-ons. File copy, from the project root:

```bash
/path/to/sdd-kit/install.sh --project --full --dry-run
/path/to/sdd-kit/install.sh --project --full --stack=laravel,nextjs
```

For an API without Next.js, use `--stack=laravel`; devenv comes with it.

**Drupal.**

```
/plugin marketplace add stasmarkov/sdd-kit
/plugin install sdd-kit@sdd-kit
/plugin install sdd-kit-drupal@sdd-kit
/plugin install sdd-kit-devenv@sdd-kit
```

File copy:

```bash
/path/to/sdd-kit/install.sh --project --full --stack=drupal --dry-run
/path/to/sdd-kit/install.sh --project --full --stack=drupal
```

A fresh full install adds the devenv add-on (the `ddev` skill) with any `--stack` except `none`; `--with=none` leaves it out. `devenv` is not accepted in `--stack`.

Do not install the ops add-on (`sdd-kit-ops`) in a Drupal project: it is built for Laravel applications and runs artisan and PHP commands.

---

## Level 2: Permissions and the data boundary

**Goal.** The data boundary from level 0 is enforced where it can be, and everyone knows which files are shared and which stay local.

**Prerequisites.** Level 1. The signed-off data boundary.

**Steps.**

1. **Add deny rules.** The installer writes no `permissions`. Add `deny` rules to the project's `.claude/settings.json` for files the tool must never read, for example:

   ```json
   {
     "permissions": {
       "deny": ["Read(./.env)", "Read(./.env.*)", "Read(./**/*.sql)", "Read(./**/*.sql.gz)", "Read(./private/**)"]
     }
   }
   ```

   Adjust the paths to where your project keeps secrets and dumps (Drupal: `settings.local.php`, the private files directory; Laravel: `.env`, `storage/`). The kit's own conservative allow and deny list, and the sandboxing advice, are in [INSTALLATION, Recommended settings](reference/installation.md#recommended-settings).
2. **Consider a sandbox (optional).** Filesystem sandboxing limits where the tool can write; it is opt-in in your own settings. Turn it on only if the phase-0 check still passes with it on. Docker and DDEV are incompatible with the sandbox, and commands you exclude from it run with full access. Do not rely on network sandboxing as a security control.
   For runs nobody watches, set `permissions.denyInsteadOfPrompting` in your user settings so a prompt becomes a reported denial instead of a stall; if you use auto mode, keep `"$defaults"` in every `autoMode` array ([INSTALLATION, Unattended runs and auto mode](reference/installation.md#unattended-runs-and-auto-mode)).
3. **Drupal: allow the gates.** Add a paste-ready `permissions.allow` block so the DDEV gates run without prompts:

   ```json
   {
     "permissions": {
       "allow": [
         "Bash(ddev exec ./vendor/bin/phpcs:*)",
         "Bash(ddev exec ./vendor/bin/phpstan:*)",
         "Bash(ddev exec ./vendor/bin/phpunit:*)",
         "Bash(ddev exec ./vendor/bin/twig-cs-fixer:*)",
         "Bash(ddev exec composer audit:*)",
         "Bash(ddev describe -j)",
         "Bash(git status:*)",
         "Bash(git diff:*)",
         "Bash(git log:*)",
         "Bash(ddev exec --dir /var/www/html/drupal ./vendor/bin/phpcs:*)",
         "Bash(ddev exec --dir /var/www/html/drupal ./vendor/bin/phpstan:*)",
         "Bash(ddev exec --dir /var/www/html/drupal ./vendor/bin/phpunit:*)",
         "Bash(ddev exec --dir /var/www/html/drupal ./vendor/bin/twig-cs-fixer:*)",
         "Bash(ddev exec --dir /var/www/html/drupal composer audit:*)"
       ]
     }
   }
   ```

   The last five rules, with `--dir`, are only for a nested site (the Drupal repo sits below the DDEV project root, for example `<root>/drupal`); drop them on a standard layout and change the folder to match. Without these rules each gate asks for approval on every run, so a workflow stalls on a prompt. Merge the block into the project `.claude/settings.json` next to the deny rules.

   **Rehearse the demo.** Before the live demo, run the exact demo ticket once on a clone of `<PROJ>` with these rules in place, run fix-bug and ship-feature once each on the presenting machine, approve "don't ask again" for any prompt that still appears, and confirm that PHPCS, PHPStan, Twig CS Fixer and PHPUnit report in `/lint --check` and `/run-tests` without a further permission prompt.

   **Large workflow note.** A run that spawns more than 25 agents shows the "Large workflow" advisory in Claude Code. It is a cost notice, not an error: confirm it, or split the work into smaller specs.
4. **Decide what is committed.**

   | Commit | Keep out of git |
   |--------|-----------------|
   | `CLAUDE.md`, `AGENTS.md`, `.claude/` (skills, rules, settings, stacks), `.mcp.json`, `docs/context/`, `docs/api/`, `.ai/specs/` | `.ai/session/` (session state and checkpoints), `.claude/settings.local.json` (personal overrides) |

   `.ai/reports/` (workflow reports that become PR bodies) is optional: commit it for an audit trail, or ignore it.
5. **Keep secrets out of `.mcp.json`.** Use `${VAR}` references; each developer keeps the real token in their environment.

**Done when.** A session asked to read `.env` is refused by the permission rule, and `.gitignore` covers the local-only files.

**Common failure.** Relying on hooks for data protection. The secret scanner only checks files the tool writes, and the production-data warning only adds context to a prompt. **Fix:** deny rules for reads, plus the written team rule.

---

## Level 3: Project context

**Goal.** The tool knows what the code cannot tell it: what the product is, the exact commands, the red lines, area conventions, and the business rules.

**Prerequisites.** Level 2. A product owner who will spend about an hour per document validating generated business rules.

**Steps.**

1. **Create the instruction files.** File-copy mode creates `CLAUDE.md`, `AGENTS.md` and `.claude/rules/` when absent. Plugin mode creates none and does not install add-on rules; fetch `CLAUDE.md`, `AGENTS.md` and the core tests rule as in [GETTING-STARTED, section 2](reference/getting-started.md#2-give-claude-your-project-context). Stack rules ship in the add-on, under `plugins/sdd-kit-<stack>/rules/` in the distribution repo; copy the ones you follow into `.claude/rules/`.
2. **Fill them in, one fact per file.** `AGENTS.md` holds the stack, the exact test, lint and build commands, and the things that must never happen. `CLAUDE.md` stays under 200 lines and imports `@AGENTS.md`. `.claude/rules/*.md` hold area conventions, each with a `paths:` glob. Replace every placeholder; treat the template's architecture bullets as examples, not defaults, and delete what does not apply.
3. **Generate the Golden Triangle.** `/write-docs --type=all` writes `docs/context/business-rules.md`, `docs/context/architecture.md` and `docs/api/api-contracts.md` from the code, each claim citing `file:line`. Rules that already exist in a wiki or PDF: `/write-docs --import <file|url> --as=business`. Background: [GETTING-STARTED, The Golden Triangle](reference/getting-started.md#the-golden-triangle).
4. **Validate the business rules.** The code shows what the system does, not what the business wants, so a bug can be written up as a rule. The product owner confirms or corrects each one. Keep each document to one to three pages.
5. **Check what loaded.** `/memory` lists `CLAUDE.md` and `AGENTS.md` at once; a path-scoped rule appears only after the session touches a file its `paths:` glob matches.

**Done when.** `/memory` shows the files, `/framework-doctor` no longer warns that `docs/context/` is missing, and the product owner has signed off the business rules.

**Common failure.** Half-filled templates. They cost tokens every session and teach nothing. **Fix:** delete what you have nothing real for; add it when a retro shows it was missed.

**Laravel.** `AGENTS.md` commands: `php artisan test`, `./vendor/bin/pint --test`, `./vendor/bin/phpstan analyse --no-progress` (prefix `ddev exec` on DDEV), and the frontend's lint, type-check and test scripts. The Laravel and Next.js add-ons ship rules for migrations, controllers, services and DTOs, pages and tests; keep the ones you follow. `/write-docs` works as designed; the Hireboard example shows the result ([worked example](examples/job-board/README.md)).

**Drupal.**

- `AGENTS.md`: stack, standards and red lines (never edit core or contrib, never change configuration without exporting it). The ddev commands (`ddev composer install`, `ddev drush cr`, `ddev drush cim -y`, and the three gates through `ddev exec`) go in `AGENTS.local.md`, imported with `@AGENTS.local.md`.
- Copy the add-on's rules (custom modules, configuration export, access checks, tests) into `.claude/rules/` and adjust them. Add `**/tests/**` and `**/*Test.php` to the core tests rule's `paths:` so it loads for PHPUnit classes.
- **Merge, don't replace.** When the repo already has an AI setup, add the kit to it:
  - `.gitignore`: add `!.claude/rules/` and `!.ai/specs/`, and `!.claude/stacks/` only when the stack overlay is shared through git. Git cannot re-include a path under an ignored directory, so these work only when the parents are ignored as `.claude/*` and `.ai/*`; change `.claude/` or `.ai/` to that form first. Also ignore `AGENTS.local.md` so a developer's local file is not committed.
  - `CLAUDE.md`: append the `##` sections of the kit's template the project lacks instead of replacing the file, and set `open-pr.base: <base branch>`.
  - `AGENTS.md`: keep it environment-neutral. Put ddev commands in each developer's `AGENTS.local.md` and import it with `@AGENTS.local.md` (add the line when absent). A `CLAUDE.local.md` in a repo without a `CLAUDE.md` stops Claude reading `AGENTS.md`.
  - Developers not on DDEV: a committed `.ddev/config.yaml` keeps the DDEV wrapper on for everyone, so their gates report `not run (ddev not running)`, and only one extending overlay applies per stack (the lowest `order` wins). Each of them adds a user-level overlay in their user stacks folder, approved with `/stack-trust`, with an `order` below the shared CI overlay's (for example 45 against `drupal-ci`'s 50), their own `execWrapper` (for example `fin exec`, or `docker compose exec -T php`) and, when the team shares a CI overlay, a copy of its `gates` list. Host gates (the gate commands run on the host without a wrapper, which needs PHP and Composer there) work only in a checkout without `.ddev/config.yaml`.
- `/write-docs` loads the `drupal-11` exploration recipe, so it finds routing and services YAML, hooks (procedural and `#[Hook]`), permissions, configuration schema, entities, plugins and JSON:API or REST. Point it at custom code (`--source=web/modules/custom`). A site with no route registry or API handler gets no `docs/api/api-contracts.md`; remove its `CLAUDE.md` reference yourself, because `/framework-doctor` still warns about it. The architecture template is a neutral skeleton filled from the real module layout.

---

## Level 4: Stack wiring

**Goal.** Every workflow detects the stack, uses the right specialist, and runs the project's real gates in the environment where PHP and Node actually live.

**Prerequisites.** Level 3. The gate commands in `AGENTS.md` pass when you run them by hand.

**How it works.** A stack is described by a `stack.json` manifest: how to detect it, which agent implements it, which gate commands verify it (`format`, `lint`, `types`, `test`, `e2e`, `build`), and an optional `execWrapper` that runs every gate as, for example, `ddev exec <command>` when `.ddev/config.yaml` exists. Without a wrapper, gates run on the host `PATH`. Field reference: [stack-manifest.md](reference/stack-manifest.md).

**Steps.**

1. **Compare the add-on's gates with your commands.** The manifest lives in the add-on (`plugins/sdd-kit-<stack>/stack.json` in the distribution).
2. **Run the gates the way a workflow does.** `/lint --check` runs format, lint and types; `/run-tests` runs the tests. Both ask the gate planner (`trust-store.mjs plan`, see [stack-manifest.md, The plan step](reference/stack-manifest.md#the-plan-step)) for each repo's commands, so they apply the stack's `execWrapper`, `requires` and `unless` exactly as the workflows do and print each skipped gate with the planner's reason.
3. **Start the environment first.** A wrapper with a running check (`requiresRunning`) reports a stopped environment as `not run (ddev not running)` instead of failing. A gate whose tools or config are missing is reported as `not run (requires <paths>)`, never sent to the fix loop.
4. **Stacks the kit does not ship, or a different wrapper.** For a new stack, run `/new-stack`, choose the project target, and approve the result with `/stack-trust`. To change how a stack the kit ships runs, write an overlay in `.claude/stacks/<name>.json` that declares `extends: <key>`: the fields it declares (for example `execWrapper`) replace the first-party ones and everything else is inherited. It runs nothing until `/stack-trust` approves it, which shows every inherited command first. A Docker Compose wrapper cannot pass `-w`, so set `working_dir:` on the compose service to the mounted project root. Rules: [stack-manifest.md, Extending a first-party stack](reference/stack-manifest.md#extending-a-first-party-stack).
5. **Prove it on a real ticket.** There is no dry-run mode for `/sdd`: a fix-bug run commits a regression test. Use a small, real bug on a feature branch.

**Done when.** `/lint --check` and `/run-tests` report each gate the project is set up for as pass or fail (not "unreachable"), every remaining gate is a "not run" or "skipped" line whose reason you expect, and the first fix-bug run reaches its gate step with the commands you expect. On Drupal, PHPCS, PHPStan and PHPUnit pass (their `(docroot)` variants on a `docroot/` site); only the alternate gates "PHPCS (project ruleset)" and "PHPUnit (project config)" and the variants for the layout you do not use may show "not run" or "skipped" (and the defaults show "skipped" when a project ruleset or `phpunit.xml` takes over).

**Common failure.** Gates run on the host where PHP is missing: the gate agent reports `unreachable`, the fix loop tries to "fix" healthy code, and the run ends BLOCKED. **Fix:** a stack with an `execWrapper`, and `ddev start` before the run.

**Laravel.** Nothing to add. The manifest runs Pint, PHPStan (Larastan through your `phpstan.neon`) and `php artisan test` (Pest included), wraps them in `ddev exec` when `.ddev/config.yaml` exists, and uses the `laravel-backend-dev` specialist. Its DDEV running check is `ddev describe -j` with `raw.status` equal to `running`, so a stopped project reports `not run (ddev not running)`: run `ddev start` before /sdd, /lint, /run-tests or a workflow. The Next.js manifest picks npm, pnpm, yarn or bun from the lockfile and runs ESLint, `tsc`, the build, Vitest and Playwright when configured. Laravel Sail or plain Docker Compose has no first-party wrapper, so the gates run on the host until you add an extending overlay (step 4), for example `.claude/stacks/laravel-sail.json`:

```json
{
  "name": "laravel-sail",
  "order": 95,
  "extends": "laravel",
  "execWrapper": { "when": "compose.yaml", "command": "docker compose exec -T laravel.test", "requiresRunning": "docker compose exec -T laravel.test true" }
}
```

Set `when` to the compose file your project has (`compose.yaml` or `docker-compose.yml`), then run `/stack-trust`.

**Drupal.**

- The Drupal stack runs its gates as `ddev exec <command>` when `.ddev/config.yaml` exists. Its running check is `ddev describe -j` with `raw.status` equal to `running`, so a gate never starts a stopped project: a stopped one reports `not run (ddev not running)`. Without `.ddev/config.yaml` the gates run on the host.
- Gates: PHPCS with the Drupal and DrupalPractice standards on `web/modules/custom`, PHPStan, and PHPUnit with `web/core` as its configuration on `web/modules/custom` (with `--fail-on-empty-test-suite`). A site on the `docroot/` layout gets the same PHPCS and PHPUnit gates on `docroot/` instead; with a `web -> docroot` symlink only the `web/` gates run. Other web roots need a root ruleset and `phpunit.xml.dist`. A project ruleset (`phpcs.xml` and its variants) or a root `phpunit.xml` takes over: the default gate reports `skipped — <file> present` and the project gate runs bare `./vendor/bin/phpcs` or `./vendor/bin/phpunit`.
- Each gate declares the paths it needs (`requires`), checked inside the container in one call. A missing one is a skip that names only what is missing, for example `not run (requires one of phpstan.neon, phpstan.neon.dist, phpstan.dist.neon; vendor/bin/phpstan)` or, on a `docroot/` site, `not run (requires web/modules/custom)` for the `web/` PHPCS gate.
- Install the tools with `ddev composer require --dev drupal/core-dev` after allowing its Composer plugins. Kernel and Functional tests need `SIMPLETEST_DB` and `SIMPLETEST_BASE_URL`; set them once with `ddev config --web-environment-add="SIMPLETEST_DB=mysql://db:db@db/db,SIMPLETEST_BASE_URL=http://web"`, then `ddev restart`. The `drupal-11` skill's "Gate setup" section has every step and maps each skip text to the setup that clears it.
- Docker Compose without DDEV: an extending overlay with `"extends": "drupal"` and `"execWrapper": { "when": "docker-compose.yml", "command": "docker compose exec -T php" }` (the example in [stack-manifest.md](reference/stack-manifest.md#extending-a-first-party-stack)).
- **Mirror your CI.** To run exactly the commands your pipeline runs, add an overlay that extends `drupal` and declares a full `gates` list; it replaces the first-party gates, and the DDEV wrapper is inherited. Replace the literal values (`--memory-limit=1G`, `--testsuite unit,kernel`, the config file names in `requires`) with the ones in your project's pipeline file, and keep a `requires` on every gate so a missing tool is reported `not run` instead of failing:

  ```json
  {
    "name": "drupal-ci",
    "order": 95,
    "extends": "drupal",
    "gates": [
      { "name": "PHPCS", "command": "./vendor/bin/phpcs", "kind": "lint", "requires": ["phpcs.xml", "vendor/bin/phpcs"] },
      { "name": "PHPStan", "command": "./vendor/bin/phpstan analyse --no-progress --memory-limit=1G", "kind": "types", "requires": ["phpstan.neon", "vendor/bin/phpstan"] },
      { "name": "PHPUnit", "command": "./vendor/bin/phpunit --testsuite unit,kernel --fail-on-empty-test-suite", "kind": "test", "requires": ["phpunit.xml.dist", "vendor/bin/phpunit"] },
      { "name": "Twig CS Fixer", "command": "./vendor/bin/twig-cs-fixer lint --no-cache", "kind": "lint", "requires": [".twig-cs-fixer.dist.php", "vendor/bin/twig-cs-fixer"] },
      { "name": "composer audit", "command": "composer audit --locked", "kind": "security", "requires": "composer.lock" }
    ]
  }
  ```

  Place it in `.claude/stacks/drupal-ci.json`. That folder is shared through git only when `.gitignore` has `!.claude/stacks/`; otherwise each developer keeps it in their user stacks folder. Run `/stack-trust` once per developer: it shows every command before approving. Twig CS Fixer needs the `TwigTransTokenParser` token parser in its config for `{% trans %}` blocks, and a finder limited to the custom modules and themes, because the command passes no path and would otherwise lint core and contrib (see the `drupal-11` skill's `references/quality-tools.md`).
- The `drupal-backend-dev` specialist agent (from `sdd-kit-drupal`) implements the work, with the `drupal-11` skill preloaded. If the add-on is missing, the run logs one fallback line and uses the default agent.

---

## Level 5: Quality gates and hooks

**Goal.** Guardrails run without anyone remembering them: in the session, at commit time, and in CI.

**Prerequisites.** Level 4.

**Steps.**

1. **Know what the hooks do.** In short: they block destructive commands and force pushes to protected branches (`main`, `master`, the remote default branch, `SDD_KIT_PROTECTED_BRANCHES`), require Conventional Commits subjects (set `SDD_KIT_COMMIT_STYLE` to `either` in the committed `.claude/settings.json` `env` to accept `PROJ-123: subject` too), scan written files for secrets, warn on prompt injection, and save session state across compaction. Stack add-ons add a test-first hook and a lint hook. The table, opt-out variables and per-host differences: [Hooks](https://github.com/stasmarkov/sdd-kit/blob/v4.10.0/share/hooks/README.md).
2. **Commit messages with ticket keys.** The commit hook checks `git commit -m` commands the session runs. It accepts a lowercase scope or a ticket key as the scope; the recommended form puts the key at the end: `fix(refund): guard top-ups (PROJ-123)` (or `fix(PROJ-123): guard top-ups`). Write the convention into `AGENTS.md`.
3. **Wire the git hook** (file-copy installs with `--full`): point `.git/hooks/pre-commit` at `.claude/hooks/pre-commit.sh`, as shown in [Hooks, Operational scripts](https://github.com/stasmarkov/sdd-kit/blob/v4.10.0/share/hooks/README.md#operational-scripts). Plugin mode does not stage these scripts.
4. **CI.** Make CI run the same commands as the stack's gates, so a green session means a green pipeline. The `ci-cd` skill writes GitHub Actions, GitLab CI or Bitbucket Pipelines, and `/fix-ci` reads the failing job from each: `gh` for GitHub, `glab` for GitLab, and read-only API calls for Bitbucket (`BITBUCKET_EMAIL` and `BITBUCKET_API_TOKEN` with read scopes). On any other CI, copy the failing command from the log into `/fix-ci local "<command>"`.

**Done when.** `/framework-doctor` passes its hook checks; in your own terminal (not from a session), `echo '{"tool_input":{"command":"git push --force origin main"}}' | .claude/scripts/block-dangerous.sh; echo "exit=$?"` prints `exit=2` (file-copy mode); and CI runs the gate commands.

**Common failure.** Hooks never fire. **Fix:** `jq --version`, then `/hooks`; in file-copy mode rerun the installer, which merges the hooks into `settings.json` and reports an invalid file instead of changing it.

**Laravel.** The test-first hook blocks edits to controllers, models, services and middleware until a matching test exists; the lint hook runs Pint on changed files. `/ci-cd` can generate a pipeline that runs Pint, PHPStan and Pest plus the Next.js gates.

**Drupal.** The test-first hook blocks edits to custom-module Controller, Form, Service(s), Access and EventSubscriber classes until the module's `tests/src` has a test named after the class or naming it; Plugin and Entity classes only get a warning, and classes directly under `src/` are not guarded. `CLAUDE_SKIP_TEST_FIRST=1` bypasses it for legacy work. The lint hook runs PHPCS on changed custom code with the same standard as the gate, through `ddev exec` when the project is running, otherwise with host PHP; it never starts DDEV.

---

## Level 6: Browser and MCP servers

**Goal.** Workflows can prove behaviour in a real browser, read current library docs, and reach the extra tools the team chose.

**Prerequisites.** Node.js on the `PATH` Claude Code sees, a browser Playwright can launch, and the app running locally.

**Steps.**

1. **Defaults.** `context7` (current library docs) and Playwright MCP (pinned, headless, no profile kept) ship with the kit. Plugin mode starts them from the plugin; a file-copy project install merges them into `.mcp.json`.
2. **Browser steps.** `fix-bug`, `ship-feature` and `greenfield-build` drive the browser through Playwright MCP, fall back to Claude in Chrome, and report "not run" when neither is available, never a pass. Choosing another browser: [INSTALLATION, Playwright in plugin mode](reference/installation.md#playwright-in-plugin-mode).
3. **Give the run a dev URL.** `/sdd` asks for it when there is a UI. Use a local address: `localhost`, `127.0.0.1`, `[::1]`, `*.localhost`, `*.test`, or DDEV's `*.ddev.site`, on every stack. A valid URL you give `/sdd` wins over the repos' own dev URLs; any other value (a staging host, `http://app.local`) is ignored with a `url argument is not a local dev URL — ignored` line, and the run falls back to the repos' dev URLs.
4. **Optional servers.** Pick from the kit's catalog and the add-ons (PhpStorm, Serena, GitHub, `laravel-boost`, and others): [INSTALLATION, MCP servers](reference/installation.md#mcp-servers).

**Done when.** `claude mcp list` shows `context7` and `playwright` connected, and a fix-bug run on a UI bug reports a browser Reproduce step, not "not run".

**Common failure.** Browser checks say "not run". **Fix:** see [INSTALLATION, Troubleshooting](reference/installation.md#troubleshooting).

**Laravel.** Pass the frontend's URL (for example `http://localhost:3000`); keep the API URL in `AGENTS.md`. Add `laravel-boost` and `github` if the team wants them.

**Drupal.** Pass the DDEV site URL, `https://<project>.ddev.site`. Run `mkcert -install` once, then `ddev restart`, so the browser trusts the certificate; `ddev utility tls-diagnose` reports what is wrong when it still warns. A custom `project_tld` works too while the project runs: the workflows accept the hostnames `ddev describe -j` reports for that site when they end in a private development TLD such as `.internal`, `.local` or `.lan` (a public or country-code host such as `staging.example.com` or `shop.co.uk` is dropped). PhpStorm users can add `phpstorm`.

---

## Level 7: The daily workflow

**Goal.** Every ticket takes the same route and ends with a reviewed, spec-traced PR.

**Prerequisites.** Levels 1 to 6. A small bug and a small feature ticket for the first run.

**Steps.**

1. **Create the branch first.** When a repo is on a base branch (`main`, `master`, `develop`, `release/*` or the origin default), `/sdd` adds `git switch -c feature/PROJ-123-<slug>` (or `fix/...`) to its launch confirmation, and fix-bug creates a `fix/` branch itself and commits only its regression-test checkpoint there. ship-feature switches off a base branch to `feature/<KEY>-<slug>` by itself, stays on any other branch, and commits nothing; the developer commits. Agents never push.
2. **Start every ticket with `/sdd`.** It classifies the request (trivial, bug, audit, decision, feature, shipped code, new app), confirms the route with you, collects every input the background workflow needs, and launches one fixed pipeline. Routes: [GETTING-STARTED, section 3](reference/getting-started.md#3-your-first-ticket-with-sdd); scenarios: [USAGE-EXAMPLES](reference/usage-examples.md).
3. **Feature route.** `/write-spec` writes `.ai/specs/spec-PROJ-123-<slug>/` with acceptance criteria, a Must NOT change list and open questions. Resolve the questions, then approve; approval records who and when, and `ship-feature` refuses a draft. `/write-spec` reads the Golden Triangle and turns a conflict with a documented rule into an open question; for larger features, `/write-spec --background` (the `create-spec` workflow) does the same research in the background.
4. **Watch and resume.** `/workflows` shows background runs. After `/clear` or the next day, `/execute-task --spec=<id> --continue` resumes; `/progress` says where you are.
5. **Check.** `/deep-review` for a blocking verdict; `/run-tests`; the audit route for a full security audit.
6. **Finish.** Paste the `/open-pr ... --report=.ai/reports/...` line from the end of the workflow report. It builds a PR body that maps every acceptance criterion to its test. Level 9 covers hosts other than GitHub.
7. **Close the loop.** `/learn "<finding>"` turns a mistake into a guard. `/spec-board` shows every spec by status.

### Proven command path

These commands have run end to end on a pilot repo; start here:

1. `/sdd` classifies the ticket and launches the route.
2. `/write-spec` writes the spec and its open questions (a feature).
3. `ship-feature` builds an approved spec (feature route).
4. `fix-bug` reproduces, fixes and re-walks a defect (bug route).
5. `/open-pr --link` renders the PR and comments its link on the ticket.
6. `/framework-doctor` checks the install at any point.

Useful, but not needed for the first ticket:

- `/execute-task --continue` (optional): resume an interrupted build.
- `/learn` (optional): turn a mistake into a guard.
- `/deep-review` (optional): a blocking second opinion.
- `/spec-board` (optional): every spec by status.

**Done when.** One bug and one feature went from ticket to merged PR through `/sdd`, with the spec, the report and the PR linked to each other.

**Common failure.** Building from an unapproved or stale spec. **Fix:** approval only counts in the conversation that builds it. Rerun `/sdd PROJ-123`: it finds the existing spec and offers build, revise or start fresh.

**Laravel.** Hireboard chapter 04 shows one feature from spec to one PR per repo: [the walkthrough](examples/job-board/README.md). With a Playwright config in the frontend, `ship-feature` leaves an `e2e/<spec>.spec.ts` regression test behind.

**Drupal.** `/sdd PROJ-123`, paste the ticket. On a bug, fix-bug reproduces it in the DDEV site, writes a failing PHPUnit test, fixes it, runs the gates through `ddev exec`, and re-walks the report. The `drupal-backend-dev` agent picks Unit, Kernel or Functional tests from the `drupal-11` testing reference (base class, `$modules`, `@group`); still review the `$modules` list, which Kernel tests do not resolve for you.

---

## Level 8: Team rollout, multi-repo and upgrades

**Goal.** Every developer runs the same reviewed kit version; split repos share one session; upgrades and rollbacks are routine.

**Prerequisites.** Level 7 works for the tech lead.

**Steps: pin one version.** Create your own marketplace that points at the kit's distribution repo, every entry pinned to a release tag and its commit; commit the marketplace and enabled plugins to each project's `.claude/settings.json`; optionally enforce it with managed settings. Full guide: [team-marketplace.md](reference/team-marketplace.md).

**Steps: each new developer.**

- [ ] Prerequisites from level 1, then install from the team marketplace (or the same file-copy flags)
- [ ] `/framework-doctor` and `/hooks`
- [ ] Their own tokens in the environment for every MCP server that needs one (`${VAR}` in `.mcp.json`)
- [ ] `/stack-trust` on their machine for any project stack manifest (approvals are per machine and per host), accepting the four Read rules it offers
- [ ] For a project-local add-on, start Claude Code with `--plugin-dir .claude/stack-addons/<add-on>` every session
- [ ] Read `AGENTS.md`, then run one small ticket with a pilot member

**Steps: split repos.** A parent folder with no `.git`, the backend and frontend cloned inside, the kit in each repo, and a root `CLAUDE.md` from the multi-repo template. Start Claude from the parent. Specs live in the repo that starts the change; `/open-pr` opens one PR per repo, backend first, cross-linked. Full guide: [multi-repo.md](reference/multi-repo.md).

**Steps: upgrade and roll back.**

- *Plugin mode:* `/plugin marketplace update <marketplace>`, then `/plugin update`, then restart. Update `sdd-kit` and its stack add-ons (for example `sdd-kit-laravel`) together: until their versions match, Detect logs a stale-manifest line and uses the core's copy of the stack. With a team marketplace, upgrade by moving its pinned tag in a reviewed PR; roll back by moving it back.
- *File-copy mode:* rerun the installer with `--dry-run` first. To pin or roll back, run a tagged release: `npx github:stasmarkov/sdd-kit#v4.10.0 install --project` (any tag; npx needs npm 11 or 12, and npm 12 also needs `--allow-git=root` after `npx`). Files the installer replaced are backed up under `.claude/.framework-backups/`. Removing the kit: [INSTALLATION, Uninstalling](reference/installation.md#uninstalling).
- Drupal rules after an upgrade (plugin and file-copy installs, because the installer copies add-on rules only when absent): `git clone --depth 1 --branch <tag> https://github.com/stasmarkov/sdd-kit <tmp>`, `diff -ru <tmp>/plugins/sdd-kit-drupal/rules .claude/rules`, then re-copy each changed rule and merge local edits by hand.
- After any upgrade: `/framework-doctor`, re-approve changed project manifests with `/stack-trust`, and run one small ticket before telling the team.

**Done when.** `/plugin` (or `.claude/.framework-version`) shows the same version on every machine, a new developer went through the checklist in under an hour, and one upgrade and one rollback were rehearsed.

**Common failure.** Developers on different versions get different routes and gates. **Fix:** the team marketplace with pinned versions; no personal installs from the public repo.

**Laravel.** The classic split: Laravel API and Next.js frontend. The Laravel add-on ships a contract-sync template; with split repos and contract sync installed, API drift becomes a `ship-feature` gate. The marketplace enables the `sdd-kit-laravel-nextjs` preset.

**Drupal.** Usually one repo. A decoupled Drupal with a separate frontend uses the same layout, but has no contract-sync check: build your own (OpenAPI diff, generated types). The marketplace enables `sdd-kit`, `sdd-kit-drupal` and `sdd-kit-devenv`.

---

## Level 9: Expert: Jira and the code host

**Goal.** Tickets flow into specs and links flow back, without copying the spec into the tracker.

**Source of truth.** Jira owns the request, priority, status and decisions. The repo owns the spec, because the spec changes with the code and is reviewed in the PR. Link, do not copy.

**Prerequisites.** Level 7 works with pasted tickets. That manual flow stays the fallback for everything below.

**Steps: Jira.**

1. **Manual, works today.** `/sdd PROJ-123`, paste the ticket text when asked. The spec folder is named after the key, so `/sdd PROJ-123` and `/open-pr --spec=PROJ-123` find it later. After approval, comment on the ticket with the spec path, the approver and the number of acceptance criteria; after the PR, its link. Keep the comment template in `AGENTS.md`.
2. **Names Jira can link.** Branches `feature/PROJ-123-<slug>` and `fix/PROJ-123-<slug>` (`/open-pr` also reads `bugfix/` and `hotfix/`), and the key at the end of commit subjects. `/open-pr` reads the key from the branch name.
3. **A tracker tool in the session.** `/sdd` uses "whatever tracker access exists": a Jira MCP server or the `jira` CLI. With one, it fetches the ticket itself and, after approval, asks before posting the spec link; it never posts silently. The kit names no tools for this, so whether a given MCP server is used is up to the session: try it once on a test ticket before the team relies on it. `/open-pr` offers to post PR links through the `jira` or `linear` CLI after it opens them, and `/open-pr --link <PR URL>` posts one existing PR's link through a tracker MCP tool or the `jira` CLI, or prints it to paste.
4. **Atlassian Rovo MCP Server** (Jira Cloud, enabled by the Atlassian org admin; calls run with each developer's own permissions). Each developer adds it once; check the endpoint against Atlassian's current documentation first:

   ```bash
   claude mcp add --transport http atlassian https://mcp.atlassian.com/v2/mcp
   ```

   Current Rovo tools include `getJiraIssue`, `addOrEditJiraIssueComment`, `transitionJiraIssue` and `getConfluenceContent`. The kit does not ship this entry. Jira Data Center is not covered by Rovo; stay manual there.

**Steps: the code host.**

| | GitHub | Bitbucket, GitLab and others |
|---|---|---|
| Opening PRs | `/open-pr` checks `gh auth status --hostname github.com`, pushes and runs `gh pr create`, one PR per repo, cross-linked. Without a working `gh` it renders instead and prints the compare URL | `/open-pr` renders: it writes the body file, prints the title, the push line and the host's next step (Bitbucket's create-PR URL, a GitLab push with merge-request options, or a generic line), and makes no gh call, commit or push. Another host passing `gh auth status --hostname <host>` (GitHub Enterprise) keeps the GitHub flow |
| Forcing it | `/open-pr --render` (alias `--dry-run`) previews the bodies without pushing | Automatic |
| PR body links | Blob links to the head commit; counterpart PRs as `owner/repo#N` (plain `<repo> PR` text when rendering) | Repo-relative file paths and plain `<repo> PR` counterparts; add the PR links yourself once the PRs exist |
| Red CI | `/fix-ci <PR number>` | `/fix-ci <PR number>` or `--run=<pipeline URL>`: GitLab through `glab`, Bitbucket with `BITBUCKET_EMAIL` and `BITBUCKET_API_TOKEN` set; otherwise `/fix-ci local "<failing command>"` |
| Ticket link | `/open-pr --link <PR URL>` posts `Pull request: <PR URL>` to the ticket after you confirm, and skips a ticket that already has it | Bitbucket links the PR to the Jira issue by itself when the key is in the branch name or the PR title; `/open-pr --link <PR URL>` is the fallback and never writes to Bitbucket |
| MCP | `github` in the kit's catalog | Not in the catalog; check whether Atlassian's Rovo MCP covers your Bitbucket Cloud workspace |

**Done when.** Every pilot ticket has a spec-link comment and a PR link, every PR names its key, and (with a tracker tool) `/sdd PROJ-123` fetches the ticket without pasting.

**Common failure.** The whole spec gets copied into the ticket and the two drift. **Fix:** the comment holds the path, the approver and the criteria count only.

**Laravel.** GitHub plus Jira or Linear: `/open-pr` runs end to end, and a `jira` or `linear` CLI lets `/open-pr` post PR links after you confirm.

**Drupal.** Jira Cloud plus Bitbucket: manual Jira flow for the pilot, Rovo MCP when you scale. `/open-pr` renders on a Bitbucket origin: run the printed push, open the printed create-PR link and paste the body file. Keep the key in the branch name so Bitbucket links the PR to the issue; when it does not, `/open-pr --link <PR URL>` comments the link on the ticket.

---

## Level 10: Expert: from pilot to scale

**Goal.** Decide with evidence whether to keep, adjust or stop, and grow without losing the process or the budget.

**Prerequisites.** A running pilot (level 7 on every ticket) and notes on how the team worked before it.

**Steps.**

1. **Watch a few signals weekly.** Are features and non-trivial bugs specced and approved before code? Do PRs carry a regression or feature test? Do reviews return fewer convention misses than before? Is pickup-to-PR time stable or shorter? Are the Golden Triangle documents validated and owned? Does the team start tickets with `/sdd` without being reminded? `/spec-board` and `/progress` show the spec side; the code host shows the rest.
2. **Hold a 30-minute retro every week.** Each miss becomes a guard, not a one-off correction: a wrong assumption goes into the business rules, a convention miss into `.claude/rules/`, a recurring code mistake through `/learn`. Send stack lessons upstream to the add-on.
3. **Control cost.** Workflows give each phase a tier (`deep`, `standard`, `light`) rather than a model. [effort-guidelines.md](reference/effort-guidelines.md) explains the trade-offs and how to pin models per run. Practical levers: let the router send small work to `/simple-task`, keep `write-spec --background` for large or unfamiliar work, and keep premium models opt-in.
4. **Upgrade deliberately.** Move the team marketplace through a reviewed PR and pilot larger upgrades with a few developers first ([team-marketplace.md, section 4](reference/team-marketplace.md#4-update-and-pinning-policy)).
5. **Go or no-go.** Did the team keep using `/sdd` without being asked? Did the business rules catch at least one real defect? Was any line of the data boundary broken?
6. **Scale.** Add the tracker integration (level 9), seats for PM and QA if they want to draft specs or test plans (`/write-spec`, the `qa-and-docs` workflow), then the next project, starting again at level 2.

**Done when.** The pilot review is written, the decision is recorded, and the next project has a start date and an owner.

**Common failure.** Usage limits or cost spikes because every request goes through the full feature pipeline. **Fix:** trust the router's trivial outcome, build interactively with `/execute-task` where a background run is overkill, and read the effort guidelines before buying bigger seats.

---

## Known limits

What each release fixed is in the [CHANGELOG](https://github.com/stasmarkov/sdd-kit/blob/v4.10.0/CHANGELOG.md). These limits are still open, each with its workaround:

- A Drupal site in a subdirectory of the repo is detected at install time, but the workflows still run from the repo root, where its gates skip → pass `repos: { backend: "<dir>" }` ([INSTALLATION.md](reference/installation.md)).
- A custom DDEV `project_tld` is accepted for Drupal only, and only while the project runs; Laravel on DDEV still reports container paths (`/var/www/html/...`) in gate output, and compose-style exec wrappers cannot run gates in a subdirectory → for Laravel on DDEV, or a stopped project, pass the `http://127.0.0.1:<port>` URL that `ddev describe` lists.
- greenfield-build commits on the current branch → create the branch first, or launch it through `/sdd`.
- On Codex only the core skill list is kept within the session-start skill list limit; each installed add-on adds its skills to that list, and Codex shortens descriptions once it passes the limit ([hosts.md](reference/hosts.md)) → install only the add-ons you use.
- Running ship-feature with no spec writes its own spec without reading the Golden Triangle → write the spec with `/write-spec` first.
- `changelog-writer` reads PRs through `gh` only, and the kit's MCP catalog has no Atlassian entry; a Drupal-on-Bitbucket pipeline gets the gate commands only, because the Drupal manifest has no `ci` block and the add-on has no CI reference yet → write the pipeline file yourself and paste the gate commands from `/framework-doctor --verbose`; no workaround yet for the changelog; follow-up: the Atlassian entry in the MCP catalog (backlog, no release yet).
- No git pre-commit fragment for Drupal → run `/lint --check` before you commit.
- Deleting a protected branch (`git push origin :main`, `--delete`) is not blocked by the hook, and `pre-deploy.sh` still warns about any production deploy from a branch other than `main` or `master` → protect branches on the code host.
- The `docker` skill covers Laravel and Next.js only → use the `ddev` skill on a DDEV project, or write the Compose wrapper in a trusted overlay.
- A project without an HTTP API still gets an `api-contracts.md` line in `CLAUDE.template.md` and a `framework-doctor` warning for the missing file → delete the line from `CLAUDE.md`; the warning stays.
- An overlay whose `requiresRunning` is a plain command gets no warning → make the command fail without side effects when the environment is stopped ([stack-manifest.md](reference/stack-manifest.md)).

---

## One-page checklist

- [ ] **0** Host chosen; seats owned by the right organization; data boundary signed off; pilot team, dates and spec approvers named
- [ ] **1** Core plus the right stack add-ons; `/framework-doctor` has no FAIL; `/hooks` lists the kit's hooks
- [ ] **2** Deny rules for secrets and dumps; `.ai/session/` and `settings.local.json` ignored; no tokens in `.mcp.json`
- [ ] **3** `CLAUDE.md`, `AGENTS.md` and rules filled; Golden Triangle generated and validated
- [ ] **4** `/lint --check` and `/run-tests` run the real gates in the right environment
- [ ] **5** Blocked-command test returns exit 2; git hook wired (file copy); CI runs the same gates; commit convention in `AGENTS.md`
- [ ] **6** `context7` and `playwright` connected; dev URL agreed; optional servers chosen
- [ ] **7** One bug and one feature shipped through `/sdd`; branch-first habit written down
- [ ] **8** Team marketplace with a pinned version; new-developer checklist done by each developer; upgrade and rollback rehearsed
- [ ] **9** Jira comment template, branch and commit naming with keys; PR path decided for your code host
- [ ] **10** Weekly signals and retro running; go or no-go review scheduled

---

## When you're stuck

| Symptom | Fix |
|---------|-----|
| Any `not run (...)` gate, `Unknown command`, `Unknown skill` or `url argument is not a local dev URL` | By message: [INSTALLATION, Troubleshooting](reference/installation.md#troubleshooting). Drupal gate setup: the `drupal-11` skill's "Gate setup" (level 4) |
| Wrong stack's rules and hooks installed | Rerun the installer with `--stack=<yours> --prune` (level 1) |
| Gates "unreachable" and the run ends BLOCKED | The tools live in a container the stack does not wrap; start it, and check level 4 |
| Hooks never fire, browser checks "not run", MCP server down | [INSTALLATION, Troubleshooting](reference/installation.md#troubleshooting) |
| Commit refused by the hook | A type is required: `fix(area): subject (PROJ-123)` or `fix(PROJ-123): subject` |
| `/open-pr` cannot find the spec | Pass `--spec=PROJ-123`, or use a `feature/`, `fix/`, `bugfix/` or `hotfix/` branch with the uppercase key |
| Ticket not fetched | No tracker tool in the session: paste the ticket (level 9) |
| `ship-feature` refuses to start | The spec is still a draft; resolve its open questions and approve it through `/sdd` |
| Anything else | `/framework-doctor --verbose` |

