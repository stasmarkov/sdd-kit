#!/usr/bin/env node
/**
 * Sums the tokens a workflow run spent, per phase, from its transcript folder.
 *
 * Usage:
 *   node workflow-cost.mjs --spec <spec id>   newest run whose journal mentions the spec id
 *   node workflow-cost.mjs --run <run id>     the run folder with that name (for example wf_03f89d66-489)
 *   node workflow-cost.mjs --latest           newest run of this project
 *
 * Runs are searched in <config dir>/projects/<project key>/<session>/subagents/workflows/<run>/, where
 * the config dir is $CLAUDE_CONFIG_DIR (default ~/.claude) and the project key is the current
 * folder's absolute path with "/" and "." replaced by "-".
 *
 * Output (JSON on stdout): { run, phases: { <phase>: { agents, newInput, cacheRead, output } }, total }
 * where newInput = input_tokens + cache_creation_input_tokens and total = newInput + cacheRead + output.
 * A transcript repeats a message's usage on several lines, so only the last usage of each message id counts.
 *
 * Exit codes: 0 printed, 2 usage error or no run folder found.
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const NOT_FOUND = 2;

/** @returns {{spec?: string, run?: string, latest: boolean}|null} null on a usage error */
function parseArgs(argv) {
  const out = { latest: false };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--latest') out.latest = true;
    else if ((a === '--spec' || a === '--run') && argv[i + 1]) out[a.slice(2)] = argv[++i];
    else return null;
  }
  return out.spec || out.run || out.latest ? out : null;
}

const projectKey = (dir) => dir.replace(/[^A-Za-z0-9]/g, '-');

/** Every run folder (with a journal.jsonl) of the project, newest journal first. */
function listRuns(projectDir) {
  const runs = [];
  let sessions = [];
  try {
    sessions = fs.readdirSync(projectDir, { withFileTypes: true });
  } catch {
    return runs;
  }
  for (const s of sessions) {
    if (!s.isDirectory()) continue;
    const base = path.join(projectDir, s.name, 'subagents', 'workflows');
    let names = [];
    try {
      names = fs.readdirSync(base);
    } catch {
      continue;
    }
    for (const name of names) {
      const journal = path.join(base, name, 'journal.jsonl');
      try {
        runs.push({ name, dir: path.join(base, name), journal, mtime: fs.statSync(journal).mtimeMs });
      } catch {
        // a folder without a journal is not a run
      }
    }
  }
  return runs.sort((a, b) => b.mtime - a.mtime);
}

function findRun(args, projectDirs) {
  for (const projectDir of projectDirs) {
    const runs = listRuns(projectDir);
    if (args.run) {
      const hit = runs.find((r) => r.name === args.run);
      if (hit) return hit;
    } else if (args.spec) {
      const hit = runs.find((r) => fs.readFileSync(r.journal, 'utf8').includes(args.spec));
      if (hit) return hit;
    } else if (runs.length) {
      return runs[0];
    }
  }
  return null;
}

/** @returns {Array<object>} the parsed JSON lines of a file; unreadable lines are skipped */
function readLines(file, mustInclude) {
  let text = '';
  try {
    text = fs.readFileSync(file, 'utf8');
  } catch {
    return [];
  }
  const out = [];
  for (const line of text.split('\n')) {
    if (!line.trim()) continue;
    // Tool results with images make most lines large; only lines carrying usage need parsing.
    if (mustInclude && !line.includes(mustInclude)) continue;
    try {
      out.push(JSON.parse(line));
    } catch {
      // a partly written last line
    }
  }
  return out;
}

const num = (v) => (Number.isFinite(v) ? v : 0);

/** Sums one run folder. */
function sumRun(run) {
  const phaseOf = new Map();
  for (const e of readLines(run.journal)) {
    if (e.type === 'started' && e.agentId) phaseOf.set(e.agentId, e.phase || 'unknown');
  }
  const phases = {};
  for (const [agentId, phase] of phaseOf) {
    const p = (phases[phase] ||= { agents: 0, newInput: 0, cacheRead: 0, output: 0 });
    p.agents += 1;
    const usageByMessage = new Map();
    for (const line of readLines(path.join(run.dir, `agent-${agentId}.jsonl`), '"usage"')) {
      const m = line.message;
      if (m && m.usage && m.id) usageByMessage.set(m.id, m.usage);
    }
    for (const u of usageByMessage.values()) {
      p.newInput += num(u.input_tokens) + num(u.cache_creation_input_tokens);
      p.cacheRead += num(u.cache_read_input_tokens);
      p.output += num(u.output_tokens);
    }
  }
  const total = Object.values(phases).reduce((n, p) => n + p.newInput + p.cacheRead + p.output, 0);
  return { run: run.name, phases, total };
}

function main() {
  const args = parseArgs(process.argv.slice(2));
  if (!args) {
    console.error('usage: workflow-cost.mjs --spec <spec id> | --run <run id> | --latest');
    return NOT_FOUND;
  }
  const configDir = process.env.CLAUDE_CONFIG_DIR || path.join(os.homedir(), '.claude');
  const cwds = new Set([process.cwd()]);
  try {
    cwds.add(fs.realpathSync(process.cwd()));
  } catch {
    // keep the plain path
  }
  const dirs = [...cwds].map((c) => path.join(configDir, 'projects', projectKey(c)));
  const run = findRun(args, dirs);
  if (!run) {
    console.error(
      `no workflow run folder found under ${dirs[0]}. Fix: run this from the project root the workflow ran in, set CLAUDE_CONFIG_DIR if your config folder is not ~/.claude, or try --latest or --run <run id> when --spec matched nothing.`,
    );
    return NOT_FOUND;
  }
  process.stdout.write(`${JSON.stringify(sumRun(run), null, 2)}\n`);
  return 0;
}

process.exitCode = main();
