# Route: feature → ship-feature

Builds one approved spec end-to-end. `/sdd` launches it only after the human approval gate (SKILL.md Step 4b).

## Args

| Arg | Meaning |
|-----|---------|
| `spec` | Spec reference: folder name (preferred), legacy number (`0042`), ticket key (`PROJ-123`), or timestamp id (`20261018-1430`). Ambiguous → the run stops and returns `candidates`. |
| `feature` | Free-text feature instead of a spec (runs Investigate + Spec itself; outside `/sdd` only). |
| `ticket` | Tracker key; names the spec folder in `feature` mode. |
| `repos` | `{ backend, frontend }` roots for a polyrepo project. |
| `url` | Dev-server URL for the browser walk in Acceptance (otherwise ports 3000/5173/8000 are probed). |
| `allowDraft` | Build a `draft` spec anyway, and build past unchecked open questions or a clarity-gate stop (the questions are recorded in the spec). Default `false`. |
| `e2e` | Write and run a Playwright regression test for the journey. Default `true` when the frontend repo has a `playwright.config.*`. |
| `maxAgents` | Agent cap for the run (integer, default 120; 60 with `profile: 'quick'`). A run that hits it stops with `agentCap` in the result and a same-run relaunch line. |
| `maxFindings` | Findings kept per review dimension (integer 1 to 50, default 8; 4 with `profile: 'quick'`). Every critical and major finding is kept; the rest come back as unverified with reason `review cap`. |
| `profile` | `'quick'` or `'standard'` (default). Quick lowers the default agent cap to 60 and `maxFindings` to 4, and runs one Converge round and one Fix round; the model tiers do not change. Propose it for a size S spec. |
| `answers` | Owner answers to the questions a previous run returned: `{ <question id>: <answer> }`. Answered questions are not asked again. |
| `models` | Per-run tier override, e.g. `{ deep: "claude-opus-5-6" }`. |

Launch with the plugin name and fall back to the bare name on "not found" ([workflow name rule](../SKILL.md#workflow-names)).

```
Workflow({ name: "sdd-kit:ship-feature", args: { spec: "spec-PROJ-123-refund-guard", repos: { backend: "../api", frontend: "../web" }, url: "http://localhost:3000" } })
```

## Phases

```
Detect       stack(s) + repo layout; untracked/WIP repos flagged; a repo with no files is left out and named once
             each task goes to the repo its label names (stack, role, path or folder name)
Investigate  ┐ feature mode only: existing implementation, user journey, broken links, docs to update
Spec         ┘ spec mode: resolve + load task lines (tasks.md + tasks-archive.md), AC, Must-NOT-change;
               Manual: tasks go to the test plan, an open Gate: task stops the run as awaiting owner
Rules        load the business-rule set (spec `brs`, `business-rules.md`, project rules file); none → no rules step effect
Prepare      on a protected branch: switch to feature/<KEY>-<slug> per repo; approved → in-progress
Build        TDD per code task with the stack's specialist; ticks tasks.md
             bug/improvement specs with Must NOT change items: guard tests first, green on unchanged code (red stops the run)
Base         per repo: the base revision (`tracked: false` repos skip it) and the files already dirty; the gates run once before any code is written as the baseline
Gates        detected tooling per repo (+ contract-sync when split repos have it, + a dependency-audit gate when the manifest declares one); auto-fix loop (max 3)
             a gate that failed the same way in the baseline is `pre-existing`: no fix agent, no block; a new failure blocks
             one light agent starts scripts/run-gates.mjs for every repo the run touched; a gate agent starts only for a
             repo with a gate that did not pass (always on Codex and Cursor, and for a stack with a build-gate guard)
             scoped to the run's changed files; lint/format failures only in other files do not block;
             unreachable ≠ pass
Before look  one light agent saves pictures of the affected pages before the build, to .ai/logs/visual/<spec>/; only when a
             task changes the look and names no design
Converge     audit code vs spec/tasks; APPEND gap tasks to tasks.md (never edits code); manual gaps
             become Manual: tasks
             └─ gaps → Build → Gates → Converge again; round-2 gaps are built once without a third
                audit; stop reason recorded
Review       5 dimensions (the fifth, `tests`, reviews the run's tests and drops a finding without a file and line), plus `business-rules` when the rule set is non-empty (one verdict per rule); one check per finding
             a critical or major finding needs its trigger, the wrong result and why no guard stops it; without one of them it counts as minor and the report lists it
             security: the `security-auditor` agent with the manifest's skills; a second, independent pass (`security:deep`) when the diff touches a risk area (auth, routes, migrations, uploads, payments, dependency manifests, env or CI config), else skipped with the reason
Fix          confirmed critical/major (and trivial minor) findings → stack agent → Gates → one re-check
             of each critical or major one; a fixed minor one counts as fixed when the gates are green; max 2 rounds, stop reason recorded
Integrity    test-integrity check: a deleted test file, a modified one no built task names, or an added skip/focus marker from the manifest fails
Second review one review of the files changed after Review (Fix rounds, the E2E test), correctness and security, plus tests when a late file is a test file; runs once, starts no Fix round
Acceptance   one browser walk per touched frontend, after the fixes: the original scenario + every AC + every
             Must-NOT-change item, and, when UI files changed, layout, desktop and mobile width, light and dark, contrast;
             UI files are the manifest's `uiPaths`; each page is compared with its design, else with its picture from before
             the build; an unrequested difference is a finding, a page without a reference is named in the report;
             a critical or major visual fault ends the run FIX-FIRST with a task for it;
             e2e/<spec>.spec.ts Playwright test for the journey, AC ids in test names, run and traced in tasks.md
Docs         doc-impact list computed in script, owners mapped by a read-only agent; existing docs updated to shipped behavior (skipped if not shippable); one grader pass, a phantom link goes back once, one that remains fails `docs`
TestPlan     manual-test.md in the spec folder: Preconditions, Test data, Steps, Must NOT change checks, Rollback; every step tagged with its AC, MNC or NFR id, coverage checked in script
Close        spec status → done and backlog slice → shipped, only when shippable, no owner gate and no `Manual:` task open; fills Traceability "Verified by"; writes the Deviations section into spec-lite.md
Report       SHIP / FIX-FIRST / BLOCKED
```

## Outputs

- Code + tests in each repo; `tasks.md` ticked, gap tasks appended under `## Phase: Gaps (converge round N)`.
- `manual-test.md` in the spec folder (TestPlan); Traceability table filled and `status: done` set by Close, which returns `close: { statusSet, sliceSet, tracedRows }`.
- `e2e/<spec>.spec.ts` in the frontend repo when e2e is on.
- On a non-shippable `{ spec }` run, confirmed findings still open are appended to `tasks.md` as code tasks under `## Phase: Review findings`; SHIP runs and inline runs append none.
- Result: `specId, specFolder, branches, built, failedTasks, awaitingOwner, resume, manualTasks, convergeRounds, converge, remainingGaps, gatesPassed, confirmedFindings, unverifiedFindings, fix, recommendation, assurance, securityReview, cost, agentCap, allowDraftUsed, relaunch, acceptanceResolved, e2e, docsUpdated, manualTestPlan, close, next, reportPath, report`. `resume` is the computed call for the owner-gate stop, and the `{spec}` relaunch call when `relaunch` is `'spec'` (then equal to `next`); `next` is the run's own relaunch line; `agentCap` is always present (`{ limit, used, reached, refused, phase }`), with `reached` true when the cap refused a call; `allowDraftUsed` is true when `allowDraft` let a draft spec through. `cost` holds agents (and tokens where a budget is set) per phase. The report is saved to `.ai/reports/ship-<spec>-<timestamp>.md` in the spec's repo.

Also returns `questions` and `assumptions` (empty lists when nothing is open; item shapes and the hand-off in [Step 5 of /sdd](../SKILL.md#step-5--hand-off)). Build assumptions come back by task id (`source: build:t<id>`). A blocking question from Investigate or Spec, or a guard test that fails on the unchanged code (`Q-guard-1`), ends the run before any task is built; relaunch with `answers`.

## Stops before Build

- Only `approved` and `in-progress` specs build. A `draft` spec stops the run with `error: 'spec not approved'`; any other non-buildable status (`done`, unknown) stops it with `error: 'spec status not buildable'`. `allowDraft: true` builds drafts only.
- A `{ spec }` run also stops on unchecked open questions in the spec with `error: 'spec has open questions'`, returning them as `openQuestions`, unless `allowDraft: true`.
- A run without `{ spec }` persists its spec as `draft`, then runs a fresh-context clarity gate. It stops as `draft` when the gate raises a question, the investigation returned open questions, or a brief rule is unvalidated (or the gate did not run). The questions are written under Open questions in the spec; approve and re-run with `{ spec }`, or pass `allowDraft: true` to build anyway.
- `unverifiedFindings` lists review findings whose check returned no verdict. A critical or major one blocks `SHIP` (FIX-FIRST); an unverified minor is listed and does not block.
- A run with several repos stops with `error` when a task's label fits no repo, or more than one. Nothing has been changed; the message names the task, its label, the repos and the fix.

## Final checks and the agent cap

A quarter of the cap, at most 20 agents, is kept for the gate script, Acceptance, the test-integrity check, the second review, Docs and TestPlan. When only these are left, other calls are refused, the refused checks block `SHIP`, and the final checks still run.

## Done when

`SHIP`: every code task built, gates green (contract-sync included), Converge returned and found no gaps (or none left unbuilt), only minor findings left after Fix (a critical or major finding counts as fixed only when its re-check refutes it), acceptance resolved (journey + all AC and NFR + no MNC change; a pass that returns nothing is not), the e2e test passing when it ran, no WIP repo. The report ends with `Next: /open-pr --spec=<id> --report=<reportPath>`, so `/open-pr` reuses the gate results and verdict instead of re-running them. The report carries an Assurance table, one row per check (stack-trust, build, gates, converge, review, `review:<dimension>`, visual, fix, acceptance, e2e, repo-warnings) and the ledger entries security-review, `security:deep`, test-integrity and second-review; `securityReview.ran` must be true (`{ ran, deep: ran|skipped|unavailable, findings }`); a `pre-existing` gate failure does not block, a `test-integrity` or `second-review` failure does; a check that failed or could not run lowers the verdict, so a skipped phase is never read as a pass. Anything less is `FIX-FIRST` / `BLOCKED` — surface the blockers. Hand-off for FIX-FIRST and stopped runs: read `relaunch` (`'spec'`: relaunch `{ spec }`, which builds the appended finding tasks; `'owner-gate'`: finish the owner gate, then the `resume` call; `'same-run'`: `resumeFromRunId` with a raised `maxAgents` when `agentCap` is set; see [Step 5 of /sdd](../SKILL.md#step-5--hand-off)). Offer `/simple-task` for small fixes.

`ABORTED`: a host error (not signed in, no account access, or a credit or usage limit) ended the run, and the result carries `abort: { kind, line, phase }` with the Fix line, for example `host session not authenticated. Fix: sign in to the host again, then re-run the same workflow`. No agent runs after the abort and no report is written, so `/open-pr --report` is not offered. `failedTasks` holds only failures from before the abort; tasks left unbuilt are in `notRun`. Changes made before the abort are uncommitted in the working tree: check `git status`, then re-run the same call.
