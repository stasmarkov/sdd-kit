# Quality tools: React Native (Expo)

Commands and tool detail behind the core `/lint`, `/run-tests`, `/security-scan`, `/upgrade-deps`, `verification-gates` and the `code-quality` agent in an Expo repo. The gate list itself comes from the stack manifest (`stack.json`); this file holds the options and examples. Run the tools from `node_modules/.bin` when they are there, never through a package runner that might download them.

## Gates

| Gate | Command | Auto-fix |
|------|---------|----------|
| Lint (ESLint with `eslint-config-expo`) | `./node_modules/.bin/eslint .` | yes, formatter-class rules only: `./node_modules/.bin/eslint . --fix` |
| Types | `./node_modules/.bin/tsc --noEmit` | no |
| Unit and component tests (Jest, `jest-expo`) | `./node_modules/.bin/jest --ci` | no |
| Bundle for iOS, Android and web | `./node_modules/.bin/expo export --platform all` | no |
| Dependencies | `npm audit --audit-level=critical` | no |
| Debug calls | grep changed files for `console.log(`, `debugger` | no |

Never add `eslint-disable`, `// @ts-expect-error`, `.skip`, `.only` or lower a coverage threshold to get to green.

## ESLint and TypeScript

```bash
./node_modules/.bin/eslint .
./node_modules/.bin/eslint src/features/jobs/JobList.tsx
./node_modules/.bin/eslint . --fix
./node_modules/.bin/tsc --noEmit
```

## Jest

```bash
./node_modules/.bin/jest --ci                                  # all tests
./node_modules/.bin/jest --ci src/features/jobs                # one area
./node_modules/.bin/jest --ci src/features/jobs/JobList.test.tsx
./node_modules/.bin/jest --ci --coverage
```

Test patterns (React Native Testing Library, mocked phone-function wrappers, test titles that start with the AC id) are in [testing.md](testing.md).

## Bundle

```bash
./node_modules/.bin/expo export --platform all     # iOS, Android and web; fails on a missing module or a bad import
./node_modules/.bin/expo export --platform web     # quicker check while working on one screen
```

The bundle check also runs while the web preview is up on port 8081.

## Dependencies

```bash
npm audit --audit-level=critical
npx expo install --check     # versions that do not match the installed Expo SDK
npx expo install <package>   # adds a package at the version of this SDK
```

Raise the Expo SDK or a major version only in a task of its own, never inside a feature.
