# AGENTS.md

This package provides Web Awesome extensions, including the `@holisticon/wa-extensions/playwright` helpers. See [README.md](./README.md) for the consumer API and examples.

## Setup and checks

- From the repo root, use the Node and npm versions declared under `devEngines` ([package.json](./package.json)). Run `npm ci` to install dependencies and `npx playwright install chromium` if the browser is missing.
- For code changes, run `npm run lint` and `npx tsc -p tsconfig.build.json` to check declarations. Run the affected browser tests, for example `npm test -- src/playwright/select/select.test.ts`. For Markdown-only edits, use `npx prettier --check AGENTS.md` (or pass the changed files).
- Playwright starts the story server via [playwright.config.ts](./playwright.config.ts). Run `npm test` for the full suite; see the [CI workflow](./.github/workflows/ci.yml) for the full build sequence. CI rejects tests that pass only on retry. Report setup or teardown failures separately from test results.
- Keep public CI usable without Pro credentials. Web Awesome Free is a dev dependency; Free, Pro, and Playwright are optional peers with matching keys in `peerDependencies` and `peerDependenciesMeta`.

## Where to make changes

- Colocate each helper, browser story, and Node test under `src/playwright/<component>/`. Keep parent-only child helpers in separate modules alongside the parent and cover them in the parent's stories and tests. Give reusable standalone helpers their own directories.
- Keep [exports/playwright.ts](./exports/playwright.ts) re-export-only: `wa` is the sole runtime export; component classes are type-only exports. Keep implementation helpers and option types internal.

## Playwright helper contracts

- Before designing a helper, inspect the installed Web Awesome implementation and [public docs](https://webawesome.com/docs/). Verify roles in Playwright, not just DevTools, and check slots, parts, and actual interaction targets.
- Follow [`wa(scope)`](./src/playwright/wa.ts) and [`ComponentFinder`](./src/playwright/locators.ts). Accept `Page`, `Locator`, and `FrameLocator`; expose the custom-element host as `root`. Keep ordinary finders synchronous and locators lazy and strict, including after host replacement. [`popover.byTrigger`](./src/playwright/popover/popover.ts) is an explicit exception: it reads the trigger's current ID asynchronously but returns a lazy popover locator without clicking the trigger.
- Offer finders only for meaningful native matches. Preserve regex/exact options and configured test IDs. Distinguish accessible names, associated labels, placeholders, and form `name` attributes. Account for supported role variants (see [the button finder](./src/playwright/button/button.ts)); don't invent role or slotted-label fallbacks or infer a container's name from its trigger.
- Use named child finders such as `select.options` and `group.radios`, not a generic children API. Respect direct ownership across nested components. Parent-only children have no top-level `wa` finder. Discovery never opens the parent; tests open dropdowns and submenus explicitly.
- Delegate user interactions to native Playwright actions and options. Use configured defaults and forward explicit timeouts; don't add fixed timeout defaults, shared timeout budgets, forced clicks, retries, or duplicate actionability checks.
- Read state or add synchronization only when required by the helper's contract, such as for idempotency or replacing a selection. Preserve existing behavior; avoid speculative nested-control restrictions. Helpers do not assert outcomes or apply effects owned by the application.
- Expose only useful, documented CSS parts as native locators. Use camelCase per segment and `__` between forwarded levels; see [the select helper](./src/playwright/select/select.ts). Map `exportparts` explicitly through the nested component, not with `::part()`. Omit deprecated aliases, and escape dynamic CSS values rather than fixed part names using the [shared locator utilities](./src/playwright/locators.ts). See the [README's part locator notes](./README.md#native-locators-and-assertions) for slot and matching behavior.

## Public API documentation

- Add concise JSDoc to every public class, constructor, method, and function, including top-level and scoped finders. Document public properties where purpose or scope matters, and link each `parts` property to its Web Awesome component's `#css-parts` section.
- Use present-tense verbs such as “Finds,” “Creates,” and “Clicks.” Describe observable behavior, prerequisites, ownership, or differences from Playwright rather than restating signatures or explaining native behavior. Do not add `@param` or `@returns` descriptions.
- Add short `@example` blocks using the public `wa` API when they clarify usage. Don't repeat class examples on methods. Update affected JSDoc and README examples when the API changes.

## Browser tests

- Import `test` and `expect` from [test/test.ts](./test/test.ts), and Playwright utilities directly from Playwright. Exercise real components through the story server.
- Use real UI interactions to exercise user behavior; don't substitute state assignment or synthetic events for user actions. Assert the resulting state and application-owned effects in the test.
- Preserve existing coverage when moving code. Cover matching, scoping, strictness, delayed rendering, host replacement, disabled states, and real events where relevant to the change.
- When moving stories or tests, update imports, story IDs (including inside frames), and documentation links. Verify that the story server can load the moved stories, not just that TypeScript compiles.
