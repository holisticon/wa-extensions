# Web Awesome Extensions

## Playwright Helpers

Test [Web Awesome](https://webawesome.com/) components with readable, component-aware helpers that complement Playwright's native locators, interactions, and assertions.

## Installation

Install the helpers and Playwright as development dependencies:

```sh
npm install --save-dev @holisticon/wa-extensions @playwright/test
npx playwright install
```

### Compatibility

| Dependency                                         | Supported version |
| -------------------------------------------------- | ----------------- |
| Playwright Test (`@playwright/test`)               | `^1.64.1`         |
| Web Awesome Free (`@awesome.me/webawesome`)        | `^3.14.0`         |
| Web Awesome Pro (`@web.awesome.me/webawesome-pro`) | `^3.14.0`         |

Use the Web Awesome edition your application needs; both editions are optional peers, and Pro is not required.

## Quick start

For an application with a user profile form:

```ts
import { expect, test } from "@playwright/test";
import { wa } from "@holisticon/wa-extensions/playwright";

test("updates a user profile", async ({ page }) => {
  await page.goto("/user-profile");

  // Scope all finders to this form.
  const form = wa(page.getByTestId("user-profile-form"));

  // Find a wa-input by its associated label.
  const email = form.input.byLabel("Email");

  await email.fill("alex@example.com");

  // Open the select, choose by label, and close it with one action.
  await form.select.byLabel("Country").selectOption({ label: "Germany" });

  // Check only if not already checked.
  await form.checkbox.byLabel("Receive updates").check();

  // Match the accessible name exactly.
  await form.button.byName("Save", { exact: true }).click();

  // CSS parts are native locators, ready for Playwright assertions.
  await expect(email.parts.input).toHaveValue("alex@example.com");
  await expect(page.getByRole("status")).toHaveText("Profile saved");
});
```

## Finding components

`wa(scope)` accepts a Playwright `Page`, `Locator`, or `FrameLocator`:

```ts
const pageComponents = wa(page);
const profileComponents = wa(page.getByTestId("profile-form"));
const embeddedComponents = wa(page.frameLocator("iframe"));
```

Finders are synchronous and lazy, except for `popover.byTrigger`, which reads the trigger's current ID asynchronously. Component locators resolve when used, including after the application replaces the element, and retain Playwright's strictness when multiple components match. Discovery does not interact with components.

Every finder supports these methods:

| Method | Matches |
| --- | --- |
| `byTestId(testId)` | The Web Awesome element's test ID, using Playwright's configured test ID attribute |
| `byTitle(text, options?)` | The Web Awesome element's title |
| `byText(text, options?)` | Text on the Web Awesome element or its descendants |
| `from(locator)` | A Web Awesome element matching the supplied locator within the finder's scope |

Text matchers accept strings or regular expressions. Text and accessible-name finders forward native Playwright matching options, including `exact` where supported.

```ts
const saveButton = wa(page).button.byName(/^Save/);
const countrySelect = wa(page).select.byLabel("Country", { exact: true });
const actionsDropdown = wa(page).dropdown.from(page.locator("#profile-actions"));
```

Use a finding method to get a component, then call its actions or access its child finders: `wa(page).select.byLabel("Country")` finds the select, `.open()` opens it, and `.options` finds options belonging to it.

The table lists component-specific finding methods in addition to the shared methods above, actions on the found component, and properties for finding its children:

| Component | Additional "Find by" methods | Actions component | Child finder properties |
| --- | --- | --- | --- |
| `button` | `byName` (button or link) | `click` | — |
| `input` | `byName` (textbox, searchbox, or spinbutton), `byLabel`, `byPlaceholder` | `fill`, `clear` | — |
| `checkbox` | `byName`, `byLabel` | `check`, `uncheck`, `setChecked` | — |
| `radioGroup` | `byName`, `byLabel` | `selectOption` | `radios` |
| `select` | `byName` (combobox), `byLabel`, `byPlaceholder` | `open`, `close`, `clear`, `selectOption` | `options`, `tags` |
| `tag` | — | `remove` | — |
| `toast` | — | `dismissAll` | `items` |
| `dropdown` | — | `open`, `close`, `selectItem` | `items` |
| `dialog` | `byName`, `byLabel` | `close` | — |
| `popover` | `byTrigger` (async) | `close` | — |

`byName` matches an **accessible name**, not a form `name` attribute. `byLabel` uses Playwright's associated-label matching; `byPlaceholder` matches the input placeholder.

A dropdown or popover is not automatically named by its trigger. Find the Web Awesome element by test ID, title, text, or a supplied locator, and interact with the trigger separately where needed.

For a popover, `await popover.byTrigger(trigger)` reads the supplied element's current ID and matches the popover's `for` attribute exactly. The trigger must exist and have a nonempty ID; for a Web Awesome button, pass the helper's `root` rather than its internal native button. Discovery does not click the trigger or open the popover. The returned popover locator remains lazy, so the popover can render later or be replaced. The ID is captured when `byTrigger` is called; call it again if the trigger's ID changes.

```ts
const help = wa(page).button.byName("Account help");
const popover = await wa(page).popover.byTrigger(help.root);
await help.click();
await expect(popover.parts.dialog).toBeVisible();
```

## Component interactions

### Selects and radio groups

Select by value using a string or `{ value }`, or by exact label using `{ label }`:

```ts
const country = wa(page).select.byLabel("Country");
await country.selectOption("de");
await country.selectOption({ label: "Germany" });

const countries = wa(page).select.byLabel("Countries");
const values = await countries.selectOption(["de", { label: "France" }]);
expect(values).toEqual(["de", "fr"]);

await wa(page).radioGroup.byName("Delivery").selectOption({ label: "Express" });
```

`select.selectOption` replaces the current selection, opens the select as needed, closes it afterward, and returns the selected values. Arrays with more than one choice require a multiple select. An empty array clears the selection through the clear button; clearing a nonempty selection requires a clearable select. Select labels use the option's Web Awesome `label` property; radio labels use the radio's exact accessible name.

Child finders stay within their owning component. Options and radios are only exposed through their parent; tags are also available through the top-level `tag` finder. Discovery does not open a select:

```ts
await country.open();
await country.options.byName("Germany", { exact: true }).click();
await country.close();

const delivery = wa(page).radioGroup.byName("Delivery");
await delivery.radios.byName("Express", { exact: true }).check();

await countries.tags.byText("France", { exact: true }).remove();
```

### Toast notifications

Trigger notifications through the application, then find them by their message within the owning stack. The visible notifications are separate from Web Awesome's live regions, so match the item text rather than an `alert` or `status` role.

```ts
const toast = wa(page).toast.byTestId("notifications");
const saved = toast.items.byText("Changes saved", { exact: true });

await expect(saved.root).toBeVisible();
await saved.dismiss();
await expect(saved.root).toHaveCount(0);

await toast.dismissAll();
```

`dismiss()` and `dismissAll()` click the native close buttons and accept Playwright click options. They do not wait for removal.

### Dropdowns and submenus

`selectItem` opens the dropdown if necessary and clicks a directly owned item by accessible name:

```ts
const actions = wa(page).dropdown.byTestId("profile-actions");
await actions.selectItem("Edit");
```

For child-level actions, explicitly open the dropdown and any submenu first:

```ts
await actions.open();
const exportItem = actions.items.byName("Export", { exact: true });
await exportItem.openSubmenu();
await exportItem.items.byName("PDF", { exact: true }).click();
```

`items` only finds directly owned items, including at each submenu level. Items support `click`, `check`, `uncheck`, `setChecked`, `openSubmenu`, and `closeSubmenu`; checked-state actions require checkbox items. These actions do not open the parent menu.

### Dialogs and popovers

Open dialogs and popovers through your application's triggers, then use the helper to dismiss them.

For a dialog, click the application's open button and dismiss it with the dialog's close button:

```ts
await wa(page).button.byName("Edit profile", { exact: true }).click();
const dialog = wa(page).dialog.byName("Edit profile", { exact: true });
await expect(dialog.parts.dialog).toBeVisible();
await dialog.close({ via: "close-button" });
await expect(dialog.parts.dialog).not.toBeVisible();
```

For a popover, click its trigger to open it and use `via: "trigger"` to click that same trigger again:

```ts
const trigger = wa(page).button.byName("Show details", { exact: true });
const popover = await wa(page).popover.byTrigger(trigger.root);
await trigger.click();
await expect(popover.parts.dialog).toBeVisible();
await popover.close({ via: "trigger" });
await expect(popover.parts.dialog).not.toBeVisible();
```

Both helpers default to Escape for `close()` and leave already-closed components unchanged. Dialogs also support `via: "close-button"` (requires a header); popovers support `via: "trigger"` (clicks the anchor referenced by `for`). Both support `via: "light-dismiss"` for an outside click. Dialog outside clicks require `light-dismiss`; outside clicks need viewport space and can activate underlying content for popovers.

Dismissal remains application-controlled and can be canceled. Assert the resulting state in your test; `close()` does not override cancellation or guarantee the component is hidden.

## Native locators and assertions

Every component exposes `root`, a native locator for the Web Awesome element itself (such as `<wa-input>`), and `parts`, native locators for its documented CSS parts. Use them with Playwright assertions and actions:

```ts
const email = wa(page).input.byLabel("Email");
await expect(email.root).toHaveAttribute("required", "");
await expect(email.parts.input).toHaveValue("alex@example.com");

const updates = wa(page).checkbox.byLabel("Receive updates");
await expect(updates.parts.checkbox).toBeChecked();
```

Part names use camelCase, with `__` separating forwarded nested parts, such as `select.parts.tag__removeButton__button`. A part locator can match zero or multiple elements depending on configuration. Parts are not slots: a part implemented as a slot may display assigned content without having DOM text itself. Assert that content on the appropriate Web Awesome element or control instead.

Actions use real clicks, keyboard input, and native Playwright operations. They use your configured Playwright defaults and accept explicit action options where supported. `input.clear()` edits the value rather than clicking its clear button; `tag.remove()` clicks the remove button, leaving the application responsible for removing the tag.

## License

[Apache-2.0](./LICENSE).
