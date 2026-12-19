---
name: add-wa-playwright-helper
description:
  Research, design, and implement a new Playwright helper for a Web Awesome component in
  wa-extensions. Use when adding component support to the wa API, not when writing tests that only
  use existing helpers.
---

# Add a Web Awesome Playwright helper

Read the repository's [AGENTS.md](../../../AGENTS.md) for helper contracts, documentation, and
checks. Look for existing standalone and parent-scoped helpers before proposing new support.

## 1. Research and propose

- Read the requested component's official
  [Web Awesome documentation](https://webawesome.com/docs/components) and link the relevant sections
  in the proposal. Compare the docs with the installed implementation. Verify roles, accessible
  names, slots, parts, and interaction targets in Playwright where they inform the API. Use existing
  stories or a temporary probe without editing repository files. Call out anything you could not
  verify.
- Propose the smallest useful public API with a short `wa(...)` example. Explain whether the helper
  is standalone or parent-owned. Use the [button helper](../../../src/playwright/button/button.ts)
  and [select helper](../../../src/playwright/select/select.ts) as examples of those two API
  patterns: `wa(scope).button` and `select.options`.
- Separate the core API from optional convenience methods and additional finders. For each proposed
  option, explain what it adds over native Playwright or the core API. Ask the user which
  convenience methods and additional finders to include, even if the recommendation is none.
- Propose browser test cases with expected outcomes. Cover how consumers find and scope the
  component, what its actions do, and which edge cases matter for the proposed API. Distinguish
  helper behavior from effects owned by the application.

## 2. Agree on the API and tests

Present the API and test cases together and wait for explicit approval of both before editing
repository files. If the API changes during review, update the affected test cases so the user can
approve the revised contract.

## 3. Plan, implement, and verify

After approval, share a brief implementation plan covering the files, public API wiring, story,
tests, docs, and verification. Then implement without asking for separate approval of the plan. If
new evidence requires a material change to the approved public API or test coverage, bring that
specific decision back to the user before making the change.

Validate through the public `wa` API against the real story server. Run the lint, declaration, and
affected browser checks from [AGENTS.md](../../../AGENTS.md). Report what passed and distinguish
setup or teardown failures from test failures.
