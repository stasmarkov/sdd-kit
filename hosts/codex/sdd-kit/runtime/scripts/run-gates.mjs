#!/usr/bin/env node
/**
 * Runs the quality gates of a workflow run and prints one JSON result, so an agent is needed only for a
 * gate that did not pass.
 *
 * Usage: node run-gates.mjs < plan.json    (from the folder the repo paths are relative to)
 *
 * Plan: { repos: [{ path, label, gates: [{ name, command }], debug?: { patterns, dirs, testPaths, fail } }] }
 *   label     names the log files ("gates:backend" gives gates-backend-<gate>.log)
 *   debug     searches the source files under dirs for debug statements; fail=false only counts the matches
 *
 * Output: { planHash, results: [{ repo, name, status, exitCode, log, matches? }] }
 *   planHash  SHA-256 of the plan text as read, without its last newline
 *   status    pass (exit code 0), fail, or stopped (the time limit was reached before the gate ended)
 *
 * Repos run side by side, the gates of one repo one after another. The full output of a gate goes to
 * <repo>/.ai/logs/gates/, which git ignores; no other file is written.
 * SDD_KIT_GATES_TIMEOUT_MS lowers the time limit of nine minutes (a Bash tool call ends after ten).
 *
 * Exit codes: 0 printed, whatever the gates returned; 2 the input is not a plan.
 */
import { createHash } from 'node:crypto';
import { execFileSync, spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const LOG_DIR = '.ai/logs/gates';
const LIMIT_MS = Math.min(Number(process.env.SDD_KIT_GATES_TIMEOUT_MS) || 540_000, 540_000);
const SHELL = fs.existsSync('/bin/bash') ? '/bin/bash' : true;
const TEST_FILE = /(^|\/)(tests?|specs?|__tests__|__mocks__|e2e)\/|[._-](test|spec)\.[^/]+$|Tests?\.[^/.]+$/;
const MAX_FILE_BYTES = 1_000_000;

const running = new Set();
let timeUp = false;
let stopped = Promise.resolve();

const isText = (v) => typeof v === 'string' && v !== '';
const isPlan = (p) => !!p && Array.isArray(p.repos) && p.repos.every((r) => r && isText(r.path) && isText(r.label)
  && Array.isArray(r.gates) && r.gates.every((g) => g && isText(g.name) && isText(g.command))
  && (r.debug === undefined || ['patterns', 'dirs', 'testPaths'].every((k) => Array.isArray(r.debug[k]))));

/** Signals the given gates and every process they started. */
function signalAll(children, signal) {
  for (const child of children) {
    try {
      process.kill(-child.pid, signal);
    } catch {
      // The gate ended by itself.
    }
  }
}

/** The path of a gate's log, relative to its repo. */
const logFile = (label, name) => `${LOG_DIR}/${`${label}-${name}`.replace(/[^A-Za-z0-9._-]/g, '-')}.log`;

function runGate(cwd, gate, log) {
  return new Promise((resolve) => {
    const out = fs.openSync(path.join(cwd, log), 'w');
    // Its own process group, so that stopping the gate also stops what it started.
    const child = spawn(gate.command, { cwd, shell: SHELL, detached: true, stdio: ['ignore', out, out] });
    let settled = false;
    const done = (exitCode) => {
      if (settled) return;
      settled = true;
      running.delete(child);
      fs.closeSync(out);
      resolve({ status: timeUp ? 'stopped' : exitCode === 0 ? 'pass' : 'fail', exitCode });
    };
    running.add(child);
    child.on('error', () => done(null));
    child.on('close', done);
  });
}

/** Debug statements in the source files git lists, tests left out; a pattern matches only at the start of a name. */
function scanDebug(cwd, debug, log) {
  const tests = [TEST_FILE, ...debug.testPaths.map((p) => new RegExp(p))];
  const dirs = debug.dirs.filter((d) => fs.existsSync(path.join(cwd, d)));
  const listed = debug.dirs.length && !dirs.length ? '' : execFileSync('git', ['ls-files', '-z', '--cached', '--others', '--exclude-standard', '--', ...(dirs.length ? dirs : ['.'])], { cwd, encoding: 'utf8', maxBuffer: 1 << 28, stdio: ['ignore', 'pipe', 'ignore'] });
  const files = [...new Set(listed.split('\0'))].filter((f) => f && !tests.some((t) => t.test(f)) && !/\.(md|mdx|txt|lock)$/.test(f));
  const patterns = debug.patterns.map((p) => new RegExp(`${/^\w/.test(p) ? '(?<![\\w$])' : ''}${p.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`));
  const matches = [];
  for (const file of files) {
    const full = path.join(cwd, file);
    const stat = fs.lstatSync(full, { throwIfNoEntry: false });
    if (!stat || !stat.isFile() || stat.size > MAX_FILE_BYTES) continue;
    const text = fs.readFileSync(full, 'utf8');
    if (text.includes('\0')) continue;
    text.split('\n').forEach((line, i) => {
      if (patterns.some((p) => p.test(line))) matches.push(`${file}:${i + 1}: ${line.trim().slice(0, 200)}`);
    });
  }
  fs.writeFileSync(path.join(cwd, log), `${matches.join('\n') || 'no debug statement found'}\n`);
  const failed = matches.length > 0 && debug.fail !== false;
  return { status: failed ? 'fail' : 'pass', exitCode: failed ? 1 : 0, matches: matches.length };
}

async function runRepo(repo) {
  const cwd = path.resolve(repo.path);
  const results = [];
  const jobs = repo.gates.map((g) => ({ name: g.name, run: (log) => runGate(cwd, g, log) }));
  if (repo.debug) jobs.push({ name: 'Debug scan', run: (log) => scanDebug(cwd, repo.debug, log) });
  for (const job of jobs) {
    const log = logFile(repo.label, job.name);
    let result = { status: 'stopped', exitCode: null };
    if (!timeUp) {
      try {
        fs.accessSync(cwd);
        fs.mkdirSync(path.join(cwd, LOG_DIR), { recursive: true });
        fs.writeFileSync(path.join(cwd, LOG_DIR, '.gitignore'), '*\n');
        result = await job.run(log);
      } catch {
        result = { status: 'fail', exitCode: null };
      }
    }
    results.push({ repo: repo.path, name: job.name, ...result, log });
  }
  return results;
}

const text = fs.readFileSync(0, 'utf8').replace(/\r?\n$/, '');
let plan = null;
try {
  plan = JSON.parse(text);
} catch {
  // Reported below with the other invalid plans.
}
if (!isPlan(plan)) {
  process.stderr.write('run-gates: the input is not a gate plan. Fix: pass the JSON plan on standard input, unchanged\n');
  process.exit(2);
}
for (const signal of ['SIGTERM', 'SIGINT', 'SIGHUP']) {
  process.on(signal, () => {
    signalAll(running, 'SIGKILL');
    process.exit(1);
  });
}
const limit = setTimeout(() => {
  timeUp = true;
  const late = [...running];
  signalAll(late, 'SIGTERM');
  // A gate can end while something it started ignores the first signal.
  stopped = new Promise((resolve) => setTimeout(() => {
    signalAll(late, 'SIGKILL');
    resolve();
  }, 2000));
}, LIMIT_MS);
const results = (await Promise.all(plan.repos.map(runRepo))).flat();
clearTimeout(limit);
await stopped;
process.stdout.write(`${JSON.stringify({ planHash: createHash('sha256').update(text).digest('hex'), results })}\n`);
