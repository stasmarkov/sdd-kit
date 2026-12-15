#!/usr/bin/env node
// Validates and resolves .claude/sdd-kit.json.
//
//   node sdd-kit-settings.mjs [--dir <folder>] [--get <key>]
//
// Without --get it prints {"settings": {key: {value, source}}, "problems": [...]} as JSON.
// With --get it prints the one value (plain text for strings, JSON otherwise) and writes
// at most one stderr line, only about that key. Sources are "env", "file" and "default".
// Workflows carry a copy of the region between the markers; a test keeps the two identical.
import { readFileSync, existsSync } from 'node:fs';
import { resolve, join } from 'node:path';
import { fileURLToPath } from 'node:url';

// --- sdd-kit settings: begin ---
const SETTINGS_FILE = '.claude/sdd-kit.json';
const SETTINGS_SECRET_KEY = /KEY|TOKEN|SECRET|PASSWORD|CREDENTIAL/i;
const SETTINGS_MAX_REGEX = 200;
const SETTINGS_DEFAULTS = { profile: 'standard', browser: 'mcp', testFirst: 'new', commitStyle: 'conventional' };
const SETTINGS_ENV = { testFirst: 'SDD_KIT_TEST_FIRST', commitStyle: 'SDD_KIT_COMMIT_STYLE', protectedBranches: 'SDD_KIT_PROTECTED_BRANCHES' };
const SETTINGS_ENUMS = {
  profile: ['quick', 'standard'],
  browser: ['mcp', 'off'],
  testFirst: ['strict', 'new', 'warn'],
};
const SETTINGS_COMMIT_STYLES = ['conventional', 'ticket', 'either', 'off'];
const SETTINGS_ROLES = ['backend', 'frontend', 'fullstack'];
const SETTINGS_KEYS = ['repos', 'profile', 'maxAgents', 'browser', 'testFirst', 'commitStyle', 'protectedBranches', 'prBase'];

const settingsList = (values) => values.map((v) => `"${v}"`).join(', ');
const settingsNonEmpty = (v) => typeof v === 'string' && v.trim() !== '';

function settingsCheckRepos(value) {
  if (!Array.isArray(value)) return 'must be an array of {path, role?, url?}';
  let backends = 0;
  for (const [i, repo] of value.entries()) {
    if (!repo || typeof repo !== 'object' || Array.isArray(repo)) return `entry ${i} must be an object {path, role?, url?}`;
    for (const k of Object.keys(repo)) {
      if (!['path', 'role', 'url'].includes(k)) return `entry ${i} has unknown key "${k}"; use path, role or url`;
    }
    if (!settingsNonEmpty(repo.path)) return `entry ${i} needs a "path" string`;
    if (repo.role !== undefined && !SETTINGS_ROLES.includes(repo.role)) return `entry ${i} role must be one of ${settingsList(SETTINGS_ROLES)}`;
    if (repo.url !== undefined && !settingsNonEmpty(repo.url)) return `entry ${i} url must be a non-empty string`;
    if (/\/\/[^/@\s]+@/.test(repo.url || '')) return `entry ${i} url carries credentials; remove the user:password part, the file never holds secrets`;
    if (repo.role === 'backend') backends += 1;
  }
  return backends > 1 ? 'allows at most one backend repo' : '';
}

function settingsCheckCommitStyle(value) {
  if (typeof value === 'string') {
    return SETTINGS_COMMIT_STYLES.includes(value) ? '' : `must be one of ${settingsList(SETTINGS_COMMIT_STYLES)} or {"custom": "<regex>"}`;
  }
  if (!value || typeof value !== 'object' || Array.isArray(value) || Object.keys(value).join() !== 'custom') {
    return `must be one of ${settingsList(SETTINGS_COMMIT_STYLES)} or {"custom": "<regex>"}`;
  }
  const pattern = value.custom;
  if (!settingsNonEmpty(pattern)) return '"custom" must be a non-empty regex string';
  if (pattern.length > SETTINGS_MAX_REGEX) return `custom regex is longer than ${SETTINGS_MAX_REGEX} characters; shorten it`;
  try {
    new RegExp(pattern);
  } catch {
    return 'custom regex does not compile; fix its JavaScript regex syntax';
  }
  return '';
}

/**
 * Validates a parsed .claude/sdd-kit.json.
 * @param {unknown} raw parsed JSON
 * @returns {{settings: object, problems: {key: string, message: string}[]}} the valid keys and one
 *   problem per invalid or unknown key; an invalid key is left out so the next source applies.
 */
function validateSettings(raw) {
  const settings = {};
  const problems = [];
  const problem = (key, message) => problems.push({ key, message });
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    problem('(file)', 'must be a JSON object; see the keys in docs CONFIGURE.md');
    return { settings, problems };
  }
  for (const [key, value] of Object.entries(raw)) {
    if (key === '$schema') continue;
    if (SETTINGS_SECRET_KEY.test(key)) {
      problem(key, 'looks like a secret and is rejected; remove it, the file never holds secrets (use an env var)');
      continue;
    }
    if (!SETTINGS_KEYS.includes(key)) {
      problem(key, `is not a setting; remove it or use one of ${settingsList(SETTINGS_KEYS)}`);
      continue;
    }
    let message = '';
    if (key === 'repos') message = settingsCheckRepos(value);
    else if (key === 'commitStyle') message = settingsCheckCommitStyle(value);
    else if (SETTINGS_ENUMS[key]) message = SETTINGS_ENUMS[key].includes(value) ? '' : `must be one of ${settingsList(SETTINGS_ENUMS[key])}`;
    else if (key === 'maxAgents') message = Number.isInteger(value) && value >= 1 && value <= 1000 ? '' : 'must be an integer from 1 to 1000';
    else if (key === 'protectedBranches') message = Array.isArray(value) && value.every(settingsNonEmpty) ? '' : 'must be an array of branch names or globs';
    else if (key === 'prBase') message = settingsNonEmpty(value) ? '' : 'must be a branch name';
    if (message) problem(key, message);
    else settings[key] = value;
  }
  return { settings, problems };
}

/**
 * Merges a workspace file with a repo file, key by key; the repo wins.
 * @param {object} workspace validated workspace settings (may be empty)
 * @param {object} repo validated repo settings (may be empty)
 * @returns {object} merged settings
 */
function mergeSettings(workspace, repo) {
  return { ...workspace, ...repo };
}

/**
 * Resolves every key to its effective value and source.
 * Order: env var, file, built-in default. protectedBranches adds the env list and the file list.
 * @param {object} file merged valid settings
 * @param {Record<string, string|undefined>} env process environment
 * @returns {Record<string, {value: unknown, source: 'env'|'file'|'default'|'env+file'}>}
 */
function effectiveSettings(file, env) {
  const out = {};
  for (const key of SETTINGS_KEYS) {
    const fromEnv = SETTINGS_ENV[key] && env[SETTINGS_ENV[key]] ? env[SETTINGS_ENV[key]] : '';
    if (key === 'protectedBranches') {
      const envList = fromEnv.split(/[\s,]+/).filter(Boolean);
      const fileList = file[key] || [];
      if (!envList.length && !fileList.length) continue;
      const source = envList.length && fileList.length ? 'env+file' : envList.length ? 'env' : 'file';
      out[key] = { value: [...new Set([...envList, ...fileList])], source };
    } else if (fromEnv) {
      out[key] = { value: fromEnv, source: 'env' };
    } else if (key in file) {
      out[key] = { value: file[key], source: 'file' };
    } else if (key in SETTINGS_DEFAULTS) {
      out[key] = { value: SETTINGS_DEFAULTS[key], source: 'default' };
    }
  }
  return out;
}
// --- sdd-kit settings: end ---

/**
 * Reads and validates the settings file of one folder.
 * @param {string} dir folder holding .claude/
 * @returns {{settings: object, problems: {key: string, message: string}[]}}
 */
function loadSettings(dir) {
  const file = join(dir, SETTINGS_FILE);
  if (!existsSync(file)) return { settings: {}, problems: [] };
  try {
    return validateSettings(JSON.parse(readFileSync(file, 'utf8')));
  } catch (e) {
    return { settings: {}, problems: [{ key: '(file)', message: `is not valid JSON (${e.message}); fix the syntax` }] };
  }
}

export { validateSettings, mergeSettings, effectiveSettings, loadSettings, SETTINGS_KEYS, SETTINGS_DEFAULTS };

function main(argv) {
  const opt = (name) => (argv.includes(name) ? argv[argv.indexOf(name) + 1] : undefined);
  const dir = resolve(opt('--dir') || process.env.CLAUDE_PROJECT_DIR || process.cwd());
  const get = opt('--get');
  const { settings, problems } = loadSettings(dir);
  const effective = effectiveSettings(settings, process.env);
  if (get === undefined) {
    process.stdout.write(`${JSON.stringify({ settings: effective, problems }, null, 2)}\n`);
    return 0;
  }
  const mine = problems.filter((p) => p.key === get || p.key === '(file)');
  if (mine.length) {
    process.stderr.write(`sdd-kit: ${SETTINGS_FILE} ${mine.map((p) => `${p.key} ${p.message}`).join('; ')}\n`);
  }
  const entry = effective[get];
  if (entry) process.stdout.write(typeof entry.value === 'string' ? `${entry.value}\n` : `${JSON.stringify(entry.value)}\n`);
  return 0;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) process.exit(main(process.argv.slice(2)));
