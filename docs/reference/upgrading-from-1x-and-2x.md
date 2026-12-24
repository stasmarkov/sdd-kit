# Upgrading from 1.x and 2.x

Use this page when the kit you have installed is older than 3.0. Run the commands under [Upgrading](installation.md#upgrading) as for any upgrade, after the steps below for your version.

## From 2.x

3.0 moves the Laravel, Next.js and docker/ddev components out of the core into add-ons.

**Plugin mode.** Install the preset, `/plugin install sdd-kit-laravel-nextjs@sdd-kit`, to keep what 2.x gave you. Namespaces
follow the plugin that ships the component: `/sdd-kit-laravel:laravel-12`, agents `sdd-kit-laravel:laravel-backend-dev`
and `sdd-kit-nextjs:nextjs-frontend-dev`. Claude Code installs the preset's dependencies; on claude.ai install each add-on yourself.
A SessionStart hint suggests the matching add-on once per project.

**File-copy mode.** Re-run `install.sh` (use `--dry-run` first). With no `--stack` it installs the Laravel and Next.js
add-ons, plus devenv on a fresh install. Moved files are replaced at their new paths, old paths are retired, and every
overwritten or removed file is backed up to `.claude/.framework-backups/<timestamp>/`. A user agent with the same name as
an add-on agent wins: the staged copy is dropped and the installer prints the fix. Use `--prune` to drop add-ons you no longer want.
Bare names keep working (`/laravel-12`, `/migrate-db`, agent `laravel-backend-dev`).

## From 1.x

Re-run the installer (or update the plugin). In file-copy mode every upgrade removes the files 1.x installed that the current kit no longer ships and backs them up first; no flag is needed. It only removes a file whose content matches a copy the kit shipped; a file you edited or replaced is listed as "kept (modified or not from the kit)" and left for you to review. `install.sh --prune` does something else: it also removes installed add-ons that you did not select.

The renamed and removed commands, agents and skills are listed in the CHANGELOG 2.0.0 entry, under [Migrating from 1.x](https://github.com/stasmarkov/sdd-kit/blob/v4.11.0/CHANGELOG.md#migrating-from-1x). Current lists: [skills](skills.md), [agents](agents.md).

If you used a moved agent (iOS, ops or design), add the add-on: `--stack=laravel,nextjs,ios --with=ops,design` or the matching `sdd-kit-*` plugins.
