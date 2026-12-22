---
name: react-native
description: Conventions for React Native apps built with Expo - folders, Expo Router, API client, phone functions, offline data, tests with Jest and Maestro, and the scaffold steps. Use when creating, editing, testing or planning work in an Expo or React Native repo.
user-invocable: false
allowed-tools: Read, Grep, Glob, Edit, Write, Bash
paths:
  - "app/src/**/*.ts"
  - "app/src/**/*.tsx"
  - "app/app.json"
  - "app/app.config.*"
  - "app/.maestro/**"
  - "app.config.*"
  - ".maestro/**"
metadata:
  last_verified: "2026-12-21"
  next_review: "2027-01-21"
  targets: "Expo SDK 58, React Native 0.88, TypeScript 6.0"
---

# React Native with Expo

The project's own rules win over this file: read the `CLAUDE.md` of the workspace and of the repo, and `docs/context/app.md` when it exists.

Skills written for Next.js (`typescript`, `tailwind-4`, `nextjs-testing`, `nextjs-15`) open by file extension and may be loaded here too. Ignore their advice about server components, Tailwind, Vitest, MSW and `NEXT_PUBLIC_*`.

| Task | Read |
|------|------|
| Creating the repo | [references/scaffold.md](references/scaffold.md) |
| Writing tests | [references/testing.md](references/testing.md) |
| Exploring the codebase (where routes, screens, the API client, phone functions and tests live) | `references/exploration-recipes.md` |
| Running the checks by hand, their options and fixes | [references/quality-tools.md](references/quality-tools.md) |

## Folders

| Folder | Holds |
|--------|-------|
| `src/app/` | routes only. Every file here becomes a screen, so no tests, helpers or components. A route renders one screen from `src/features` |
| `src/features/<area>/` | screens, parts and hooks of one area, with their tests beside them |
| `src/ui/` | shared parts and the theme |
| `src/api/` | the API client, the generated types, the query hooks |
| `src/device/` | one small wrapper for each phone function |

## Data

- One client in `src/api` adds the token, the language and the app version, and turns an error code into a text key. Screens never call `fetch`.
- Types come from the API contract. Do not write a second copy by hand.
- An unknown enum value or card kind never breaks a screen: old versions of the app stay on phones for months. Skip it or show a neutral form, and test it.
- Validate what comes from the network once, in the client.

## Phone functions

- A wrapper in `src/device/<name>.ts` with a `<name>.web.ts` beside it. The web version does nothing harmful and records the call, so the browser check of the kit can open every screen.
- Ask for a permission at the moment it is needed, never at the start, and make the screen work after a refusal.
- Expo Go has only its built-in native modules. A package with its own native code needs a development build: `npx expo run:android` or `eas build --profile development`.

## Interface

- `FlashList` or `FlatList` for anything that scrolls, never `map` inside a `ScrollView`.
- Colours, spacing and type sizes from the theme in `src/ui`. No colour codes in screens.
- Every text through the translation files.
- Touch targets of at least 44 points, `accessibilityRole` and a label on every pressable, and a layout that survives larger system text.
- `Platform.select` for small differences, `.ios.tsx` and `.android.tsx` files for large ones.

## Checks

The commands live in the add-on's `stack.json`: ESLint, tsc, Jest, a bundle for all platforms, npm audit. Never run them through `npx` when `node_modules/.bin` has the tool.
