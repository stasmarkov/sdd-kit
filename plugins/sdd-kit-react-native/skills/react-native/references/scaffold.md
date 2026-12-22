# Creating an Expo repo that passes every check

Tried on 21 December 2026 with create-expo-app 5.0.0, SDK 58 and npm. All five checks passed on the result. Without steps 3 to 5 the untouched template fails tsc and Jest.

1. **Version.** Use the SDK the project's documents name. Template for one SDK: `--template default@sdk-58`.

   ```bash
   npx create-expo-app@latest app --template default@sdk-58 --no-agents-md --yes
   ```

   `--no-agents-md` stops it from writing its own `AGENTS.md` and `.claude/settings.json`; SDD Kit owns those files. It also runs `git init` and makes a first commit of the template. Keep that commit, the kit adds its own after it.

2. **Tools for the checks.** ESLint stays below 10, because the rules of Expo crash on 10.

   ```bash
   cd app
   npm install --save-dev jest@~30.5.2 jest-expo@~58.0.17 @types/jest@^30 eslint@9 eslint-config-expo@~58.0.4 @testing-library/react-native@^14.1.1
   ```

   For any other SDK these numbers are wrong. Then use the commands from the Expo docs, which pick the versions: `npx expo install jest-expo jest @types/jest --dev`, the same for `@testing-library/react-native` and `eslint-config-expo`, and `eslint@9` with npm.

3. **Remove the demo.** Delete `src/components`, `src/hooks`, `src/constants`, `src/global.css`, `src/app/explore.tsx` and `scripts/`, and the `reset-project` script in `package.json`. The demo imports CSS files, which Jest cannot read. Do not run `npm run reset-project`: it asks questions.

4. **`tsconfig.json`:** add `"types": ["jest", "expo/types"]` to `compilerOptions`. Without `jest`, TypeScript 6 does not know `it` and `expect`. Without `expo/types`, a fresh clone and CI fail until somebody has started the dev server once.

5. **`eslint.config.js`:**

   ```js
   const { defineConfig } = require('eslint/config');
   const expoConfig = require('eslint-config-expo/flat');

   module.exports = defineConfig([expoConfig, { ignores: ['dist/*', '.expo/*', 'src/api/schema.d.ts'] }]);
   ```

6. **`package.json`:** `"jest": { "preset": "jest-expo" }`, and the scripts `"typecheck": "tsc --noEmit"` and `"test": "jest --ci"`.

7. **`app.json`:** `"web": { "output": "single" }`. The template sets `server`, which this app does not need: the browser is only a preview.

8. **First files.** `src/app/_layout.tsx` with a `Stack`, `src/app/index.tsx` that renders one screen from `src/features`, and that screen's test beside the screen.

9. **Run the five checks** from the repo root and report each:

   ```bash
   ./node_modules/.bin/eslint .
   ./node_modules/.bin/tsc --noEmit
   ./node_modules/.bin/jest --ci
   ./node_modules/.bin/expo export --platform all
   npm audit --audit-level=critical
   ```

`npm audit` lists high findings in the tools of Expo on a fresh project. They do not stop the check; critical ones do.
