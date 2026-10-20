# Web Awesome Extensions

## Component tests

Tests use regular `@playwright/test` and its built-in `mount` fixture against a small Lit story
gallery. Stories load the library's browser-ready components from `dist`, so tests exercise the
emitted package code. Vite serves the gallery and compiles the story wrappers only; no decorator
transform or experimental Playwright component-testing runtime is needed. Starting the gallery
automatically builds the library first.

```sh
npm ci
npx playwright install chromium firefox webkit
npm test                 # Chromium, Firefox, and WebKit
npm run test:components  # Chromium only
npm run lint             # Formatting and TypeScript checks
```

For debugging, run `npm run test:components -- --ui`, or `npx playwright show-report` after a run.
Failures retain traces and screenshots in the ignored Playwright output directories.

### Writing stories and tests

- Place named scenario exports in `src/**/*.story.ts` next to the component. Import the component's
  built registration module from `dist` (not its TypeScript source), and return a Lit `html`
  template. For example, `validity.story.ts` imports
  `../../../dist/src/components/validity/vality.js`. Use `.property=${value}` for JavaScript
  properties, `?attribute=${value}` for boolean attributes, and `@event=${handler}` for event
  listeners.
- Story IDs are the path under `src/` without `.story.ts`, plus the export name. For example,
  `components/validity/validity/WithInput`; unique suffixes such as `validity/WithInput` also work.
  Missing or ambiguous stories reject `mount()`.
- Add specs in `tests/components/`, importing `test` and `expect` from `@playwright/test`. Scope
  queries from the locator returned by `mount()`. Playwright locators pierce open shadow roots, so
  prefer accessible queries such as `component.getByRole("textbox", { name: "Name" })`.
- Pass serializable props to `mount()`. Use `mount<typeof Story>()` with a **type-only** story
  import to type-check props without loading browser components in Node. `component.update()` reuses
  the Lit render root, preserving element instances and internal state for the same template.
- Keep event handlers and scenario state in the story. Record event payloads into hidden inputs and
  assert using `toHaveValue()`; see `RecordingInput` in `validity.story.ts`.

The gallery imports Web Awesome's global styles, and waits for Lit updates in both light DOM and
nested open shadow roots after mounting or updating. Stories must explicitly import their custom
elements before rendering. Stories and the gallery are excluded from library builds and npm
packages. The library's ES2025 TypeScript build handles decorators; the test server does not
recompile the components from source.

### Inspecting a story manually

Run `npm run test:gallery` and open <http://127.0.0.1:3100/playwright/gallery/index.html>. The page
starts empty; in the browser console:

```js
await window.mount({ story: "validity/WithInput", props: { invalid: true } });
await window.unmount();
```

After changing library sources, restart the gallery to rebuild `dist`. Story wrapper edits are
served directly by Vite.
