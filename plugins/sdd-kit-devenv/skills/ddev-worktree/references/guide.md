# ddev-worktree guide

An urgent fix while another session is busy: `ddev-worktree` makes a second, separate copy of a DDEV project, with its own folder, branch, address and database, and deletes all of it afterwards. The original keeps running and is not switched, stopped or changed.

One Python file with no packages. Needs Docker, git 2.31 or newer, DDEV 1.25.4 or newer and Python 3.9 or newer. PostgreSQL, MySQL and MariaDB.

## Use

In a session, type `/ddev-worktree <name>`. For a terminal, add this alias to your shell profile. It looks the script up on each call, so a plugin update does not break it:

```bash
alias ddev-worktree='s=$(find -L ~/.claude -maxdepth 14 -path "*ddev-worktree/scripts/ddev-worktree" 2>/dev/null | head -1); python3 "${s:?ddev-worktree not found}"'
```

The alias looks only in your home folder, never in the project, so a file planted in a repository cannot run. With the kit installed in the project itself, run `python3 .claude/skills/ddev-worktree/scripts/ddev-worktree`.

Run it inside the project, with the original started:

```bash
ddev-worktree new fix-login --dry-run   # what it would make
ddev-worktree new fix-login             # make it
cd ~/ddev-worktrees/<project>/fix-login # start a new session here
```

Commit and push the fix from there. Then:

```bash
ddev-worktree remove fix-login          # shows what would be deleted
ddev-worktree remove fix-login --yes    # deletes it
```

| Command | What it does |
|---|---|
| `new NAME` | New branch `hotfix/NAME` from the remote's main branch, not from the branch you are on |
| `new NAME --db before-spec` | Fills the database from a DDEV snapshot instead of the current data |
| `new NAME --db empty` | Starts with an empty database |
| `new NAME --branch B` | Uses branch B if it exists |
| `list` | All copies, with address, branch, uncommitted work and folder (`missing` or `replaced: <path>` when it is not the copy's checkout any more) |
| `leftovers` | Copies whose folder was deleted by hand. `--remove --yes` deletes what they left |

The copies go to `~/ddev-worktrees/<project>/`. Set `DDEV_WORKTREE_HOME` to use another folder.

**Mind the database when a spec is half done.** The copy gets the data as it is now, so it also has the tables that the unfinished spec already changed, while its code is from the main branch. Take `ddev snapshot --name=before-spec` before starting a spec and use `--db before-spec` for urgent fixes.

## What changes in the copy

| Kind | DDEV does it by itself | The script does the rest |
|---|---|---|
| Any project | nothing | Own project name and host names. Fixed host ports are dropped. `web_environment` values that name the original's address |
| Laravel | `APP_URL`, `DB_*` and `MAIL_*` in `.env` | Everything else in `.env` that names the original: `SESSION_DOMAIN`, `SANCTUM_STATEFUL_DOMAINS`, `REVERB_HOST` and so on |
| Drupal | writes `settings.ddev.php` with the database | `settings.php`, `settings.local.php` and other `settings*.php` in every site, `trusted_host_patterns` included, and `sites.php` |
| Drupal multisite | the first site only | Every site gets its own address (`blog.ddev.site` becomes `blog.<copy>.ddev.site`) and all databases are copied |
| Others | depends on the type | Git-ignored local files (`.env*`, `wp-config.php`, `app/etc/env.php`, `auth.json` and similar) are brought over and their addresses swapped |

- **Local files** are changed directly, since git ignores them. If the copy's branch does not ignore them, they are added to `.git/info/exclude`, so `.env` and `auth.json` cannot be committed by accident.
- **Committed files** are normally only reported. They are changed in two cases: a Drupal settings file, or a file that names the original's containers (`ddev-<project>-db`), because the copy would then write into the original's database. Such a change is hidden from git in the copy, so a fix cannot commit it. If the fix itself has to edit that file, run `git update-index --no-skip-worktree FILE` first, and restore the address before you commit.

## `.ddev-worktree.json`

What the script cannot guess goes in `.ddev-worktree.json` next to `.ddev`. All keys are optional:

```json
{
  "copy": ["web/sites/default/files"],
  "env": {".env": {"CACHE_PREFIX": "{name}"}},
  "hosts_in": ["config/services.php"],
  "replace": [{"file": ".env", "from": "old text", "to": "https://{host}"}],
  "setup": ["php artisan storage:link", "npm ci && npm run build"]
}
```

`{name}`, `{slug}`, `{host}`, `{main_name}` and `{main_host}` are filled in. `setup` runs in the web container, and `new --dry-run` shows its commands first. The file is read from the commit the copy starts from, or from the original when that commit has none. Paths stay inside the copy: one that leads out of it through a symlink stops the command. Extra ignored files can also be listed in `.worktreeinclude`, the file Claude Code uses for the same purpose.

## Not covered

- **Addresses stored inside the database**, as WordPress and some Drupal and shop modules do. Use `setup`, for example `wp search-replace {main_host} {host}`. That example is not tested.
- **Drupal multisite** where a site folder is named after the original's address, or where `sites.php` works the addresses out in code. The first is reported, the second is not.
- **Uploaded files** come only if listed in `copy`. There are no shared or synchronised upload folders.
- **Services outside DDEV**, such as a cloud bucket or a mail API: the copy uses the same keys as the original.
- **DDEV set up outside the git repository** (a parent folder). The script stops and says so.
- **The project's own DDEV hooks** do not run on the first start, only on later ones.

## Why it is safe

- The original is only read. The one exception is a temporary snapshot in `.ddev/db_snapshots`, deleted before the command ends, and a few lines in `.git/info/exclude` (three for DDEV's files, one per local file that the branch does not ignore), a private list that is never committed.
- Before anything is made, a note goes into `.git/ddev-worktree/`. It survives when the folder is deleted by hand, so `leftovers` can still find the database.
- Removal order: DDEV and database, then the folder, then the note. If a step fails, run the same command again.
- It stops at uncommitted work, at commits that are on no branch, at a locked worktree, and when DDEV knows the name at another folder.
- A hand-deleted copy whose folder now holds other files, or database snapshots, is never deleted. `leftovers` reports and skips it, and `remove` stops.
- `remove --yes` on an intact copy deletes its folder and database, files that git ignores included. Move snapshots or other files you want to keep out of the copy first.
- If making a copy fails, what was made is taken away again.
- A branch with commits stays. An unused one is deleted with the copy.

## No WorktreeCreate hook

The kit ships no `WorktreeCreate` hook that would call this script. Every helper agent that asks for a worktree would get its own DDEV project and database, and Claude Code does not run the removal hook when they finish (hooks documentation, read 22 December 2026). The projects and databases would pile up.

## Alternative

[ddev-worktree-kit](https://github.com/BODYA7979/ddev-worktree-kit) covers MySQL and MariaDB projects that need shared uploads.
