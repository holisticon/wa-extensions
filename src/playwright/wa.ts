import type { Scope } from "./locators.ts";
import { BadgeFinder } from "./badge/badge.ts";
import { ButtonFinder } from "./button/button.ts";
import { DropdownFinder } from "./dropdown/dropdown.ts";
import { DialogFinder } from "./dialog/dialog.ts";
import { PopoverFinder } from "./popover/popover.ts";
import { InputFinder } from "./input/input.ts";
import { CheckboxFinder } from "./checkbox/checkbox.ts";
import { RadioGroupFinder } from "./radio-group/radio-group.ts";
import { SelectFinder } from "./select/select.ts";
import { TagFinder } from "./tag/tag.ts";

/**
 * Creates lazy Web Awesome finders scoped to a Playwright page, locator, or frame locator.
 * Discovery does not interact with components; actions use Playwright's configured defaults.
 *
 * @example
 * ```ts
 * await wa(page).button.byName("Save", { exact: true }).click();
 * await wa(page.getByRole("dialog")).input.byLabel("Name").fill("Alex");
 * ```
 */
export function wa(scope: Scope) {
  return {
    badge: new BadgeFinder(scope),
    button: new ButtonFinder(scope),
    dropdown: new DropdownFinder(scope),
    dialog: new DialogFinder(scope),
    popover: new PopoverFinder(scope),
    input: new InputFinder(scope),
    checkbox: new CheckboxFinder(scope),
    radioGroup: new RadioGroupFinder(scope),
    select: new SelectFinder(scope),
    tag: new TagFinder(scope),
  };
}
