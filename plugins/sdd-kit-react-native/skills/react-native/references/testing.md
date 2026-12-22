# Tests

| Level | Tool | For |
|-------|------|-----|
| Logic, hooks, screens | Jest with `jest-expo` and React Native Testing Library | nearly everything |
| The main journey on a phone | Maestro, `.maestro/<slice>.yaml` | what a browser cannot show: calls, calendar, notifications |

- Tests stand beside the file they test: `feed-screen.test.tsx`. Never in `src/app`, where every file becomes a screen.
- `render` is asynchronous in version 14 of the Testing Library:

  ```tsx
  import { render, screen } from '@testing-library/react-native';

  import { FeedScreen } from './feed-screen';

  it('AC-1: shows the feed heading', async () => {
    await render(<FeedScreen />);
    expect(screen.getByRole('header', { name: 'Feed' })).toBeTruthy();
  });
  ```

- Find elements by role and label, as a person does. `testID` only when nothing else fits.
- Replace the client in `src/api` or a wrapper in `src/device`, not the library under it. Answers are copied from the API contract.
- Always test: an empty answer, an error, no connection with saved data, an unknown enum value.
- Tests never call a real API.
- A Maestro flow needs an emulator or a phone. When there is none, say so and list the flow as not run. Never report it as passed.
