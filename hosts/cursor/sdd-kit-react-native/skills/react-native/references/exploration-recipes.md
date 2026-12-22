# Exploration recipes: React Native (Expo)

Glob and Grep patterns the `code-explorer` agent uses in an Expo repo. Every finding cites `file:line`.

## App

| Looking for | Glob | Grep |
|-------------|------|------|
| Routes | `src/app/**/*.tsx`, `src/app/**/_layout.tsx` | the screen name as a file or folder name, `<Stack`, `<Tabs` |
| Screens and their parts | `src/features/**/*.tsx` | the screen title, `export function .*Screen` |
| API client and types | `src/api/**` | `fetch(`, `EXPO_PUBLIC_API`, the endpoint path, the resource name |
| Query hooks | `src/api/**/*.ts`, `src/features/**/use*.ts` | `useQuery(`, `useMutation(` |
| Phone functions | `src/device/*.ts`, `src/device/*.web.ts` | `expo-notifications`, `expo-calendar`, `Linking.openURL`, `requestPermissionsAsync` |
| Theme and shared parts | `src/ui/**` | the colour or spacing token name |
| Translations | `src/**/locales/**`, `src/i18n/**` | the text key |
| Native settings | `app.json`, `app.config.*`, `eas.json` | `plugins`, `permissions`, `infoPlist`, `scheme` |
| Platform splits | `**/*.ios.tsx`, `**/*.android.tsx`, `**/*.web.ts` | `Platform.select(`, `Platform.OS` |

## Tests

| Looking for | Glob | Grep |
|-------------|------|------|
| Jest and React Native Testing Library | `src/**/*.test.ts`, `src/**/*.test.tsx` | `describe(`, `it('AC-`, the screen name |
| Maestro flows | `.maestro/**/*.yaml` | `appId`, the screen text |
