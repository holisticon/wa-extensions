# AGENTS.md

## Playwright helpers

- Inspect the installed Web Awesome implementation and its public documentation before designing a helper. Verify actual Playwright roles, slots, parts, and clickable surfaces; Chrome DevTools accessibility roles are not necessarily Playwright query roles.
- Follow the existing `wa(scope)` / `ComponentFinder` pattern. Accept `Page`, `Locator`, and `FrameLocator` scopes; keep discovery synchronous, lazy, strict, and valid after host replacement. Return the custom-element host as `root`.
- Preserve native Playwright matching, regex/exact options, configured test IDs, and distinctions between accessible names, labels, placeholders, and form `name` attributes. Do not invent role or slotted-label fallbacks.
- Offer only finders with a meaningful native matching target. A component can have different roles depending on its configuration (e.g. a button with `href` renders a link); `byName` must account for supported variants. A trigger's accessible name does not automatically name its parent container.
- Expose named, parent-scoped child finders (e.g. `select.options`, `group.radios`), not a generic children API. Parent-only children have no top-level `wa` finder. Respect ownership so child queries cannot escape into another component or nested group.
- Child discovery must not open or otherwise interact with its parent. Keep opening dropdowns and submenus explicit in tests.
- Keep each parent component's implementation, stories, and tests together under `src/playwright/<component>/`. Put parent-only child helpers there as separate modules; integrate their scenarios into the parent's stories/tests. Keep reusable standalone components separate. Stories and tests remain separate files (browser vs. Node).
- Keep `exports/playwright.ts` re-export-only: `wa` is the runtime entry point; component objects are type-only exports. Keep implementation helpers and option types internal.

## Minimal behavior

- **Do not be overly defensive.** Delegate directly to native Playwright actions and their option signatures wherever possible. Do not duplicate actionability checks, add speculative nested-control restrictions, or assert outcomes inside action helpers.
- Retain state reads only for required behavior such as idempotency and multi-selection replacement. Add synchronization only for a demonstrated need; distinguish necessary waiting from redundant assertions. Do not silently change existing contracts to simplify code.
- Use real UI interactions. Do not assign component state or dispatch synthetic events to simulate user actions. Leave assertions and application-owned effects to tests.
- Use Playwright's configured defaults and forward explicit timeouts. Do not add fixed default timeouts, shared timeout budgets, forced clicks, or retry frameworks.
- Expose only useful, documented CSS parts as native locators with readable camelCase names. Link every `parts` property to its component documentation's `#css-parts` section. Parts are not slots; omit deprecated aliases and obvious or legacy implementation commentary.
- Map forwarded `exportparts` explicitly through the nested component; `::part()` is a styling mechanism, not a locator selector. Part locators may match zero or multiple elements. A part implemented as a `<slot>` may have no DOM text despite displaying assigned content; assert the appropriate host or control when checking that content.
- Escape dynamic CSS values, not hardcoded part names. Reuse existing utilities instead of introducing parallel abstractions or convenience methods without a concrete need.

## Public API documentation

- Add concise, helpful JSDoc to every public class, constructor, method, and function, including finders exposed through `wa` and scoped child finders. Document public properties such as `root`, `parts`, and child finders where their purpose or scope matters.
- Use consistent present-tense wording: "Finds" for discovery, "Creates" for factories and constructors, and concrete action verbs such as "Clicks", "Checks", or "Opens" for interactions. Describe observable behavior rather than implementation details or restating the signature.
- Assume familiarity with Playwright. Document helper-specific behavior and meaningful deviations; do not explain inherited matching, actionability, strictness, timeout, or option semantics unless they differ from Playwright.
- Match the style and detail level of neighboring APIs. Prefer one concise sentence; add detail only for non-obvious behavior, prerequisites, or ownership.
- Avoid implementation narration and lists of things a method does not do unless they prevent a likely misunderstanding.
- Explain meaningful distinctions and prerequisites: accessible names versus form `name` attributes, parent ownership, explicit opening of menus, idempotency, and application-owned cancellation or effects. Keep descriptions aligned with the implementation and native Playwright behavior.
- Add short, realistic `@example` blocks only when they clarify usage beyond the signature and description. Use the public `wa` API rather than constructing internal helpers. Add method-level examples only when they demonstrate something not already clear from the class-level example; do not duplicate examples.
- Do not add `@param` or `@returns` descriptions. Keep types in TypeScript signatures and describe only useful behavior or constraints in prose.
- Review documentation whenever the API changes. Replace unclear, outdated, or inconsistent JSDoc, preserve CSS-parts documentation links, and ensure examples remain valid for the documented behavior.

## Verification

- Import `test` and `expect` from `test/test.ts`; import Playwright-specific utilities directly from Playwright. Exercise real components through the story server.
- Preserve coverage when moving code. Test relevant behavior: matching/scoping, strictness, delayed rendering, replacement, disabled states, events, and component-specific interactions.
- When moving stories or tests, update relative imports, gallery story IDs (including IDs inside frame setup), and documentation paths. Verify discovery through the story server, not just TypeScript compilation.
- Run `npm run lint`, declaration generation (`tsc -p tsconfig.build.json`), and affected browser tests. Distinguish passing tests from setup/teardown failures; do not report a failed runner as an entirely successful run. Keep relevant API documentation current.
- Public CI must work without Pro credentials: Free is a development dependency; Free, Pro, and Playwright peers remain optional with matching dependency/metadata names.
