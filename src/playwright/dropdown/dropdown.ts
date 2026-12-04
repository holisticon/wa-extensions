import type WaDropdown from "@awesome.me/webawesome/dist/components/dropdown/dropdown.js";
import type { Locator } from "@playwright/test";
import { ComponentFinder, type Scope, type TextMatch } from "../locators.ts";
import { DropdownItemFinder } from "./dropdown-item.ts";

/**
 * Interacts with a Web Awesome dropdown and its directly owned items.
 *
 * @example
 * ```ts
 * const actions = wa(page).dropdown.byTestId("actions");
 * await actions.selectItem("Edit");
 * ```
 */
export class DropdownComponent {
  /** The `wa-dropdown` element as a native Playwright locator. */
  readonly root: Locator;
  /** The slotted trigger element as a native Playwright locator. */
  readonly trigger: Locator;
  /**
   * Native locators for documented CSS parts; a locator may match zero or multiple elements.
   * @see https://webawesome.com/docs/components/dropdown/#css-parts
   */
  readonly parts;
  /** Finders for directly owned items; discovery does not open the dropdown. */
  readonly items: DropdownItemFinder;
  private readonly triggerControl: Locator;

  /** Creates a component wrapper for a `wa-dropdown` element locator. */
  constructor(root: Locator) {
    this.root = root;
    this.trigger = root.locator(':scope > [slot="trigger"]');
    this.triggerControl = this.trigger
      .and(root.page().locator(":not(wa-button)"))
      .or(this.trigger.locator('[part~="button"]'));
    this.parts = { menu: root.locator(':scope > wa-popup > [part~="menu"]') } as const;
    this.items = new DropdownItemFinder(
      root.locator("css:light=:scope > wa-dropdown-item:not([slot])"),
    );
  }

  /** Clicks the trigger to open the dropdown if it is not already open. */
  async open(options?: Parameters<Locator["click"]>[0]): Promise<void> {
    if (!(await this.root.evaluate((el) => (el as WaDropdown).open, undefined, options))) {
      await this.triggerControl.click(options);
    }
  }

  /** Opens the dropdown if needed and clicks a directly owned item by accessible name. */
  async selectItem(name: TextMatch, options?: Parameters<Locator["click"]>[0]): Promise<void> {
    await this.open(options);
    await this.items.byName(name, { exact: true }).click(options);
  }

  /** Presses Escape in the menu if the dropdown is open; dismissal can be canceled. */
  async close(options?: Parameters<Locator["press"]>[1]): Promise<void> {
    if (await this.root.evaluate((el) => (el as WaDropdown).open, undefined, options)) {
      await this.parts.menu.press("Escape", options);
    }
  }
}

/** Finds `wa-dropdown` elements within a Playwright page, locator, or frame locator. */
export class DropdownFinder extends ComponentFinder<DropdownComponent> {
  /** Creates a `wa-dropdown` finder restricted to the supplied scope. */
  constructor(scope: Scope) {
    super(scope.locator("wa-dropdown"), (root) => new DropdownComponent(root));
  }
}
