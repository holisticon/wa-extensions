import type WaDropdownItem from "@awesome.me/webawesome/dist/components/dropdown-item/dropdown-item.js";
import type { Locator } from "@playwright/test";
import { ComponentFinder, type NameOptions, type TextMatch } from "../locators.ts";

/**
 * Interacts with a Web Awesome dropdown item and its directly owned submenu items.
 *
 * @example
 * ```ts
 * const actions = wa(page).dropdown.byTestId("actions");
 * await actions.open();
 * const exportItem = actions.items.byName("Export");
 * await exportItem.openSubmenu();
 * await exportItem.items.byName("PDF").click();
 * ```
 */
export class DropdownItemComponent {
  /** The `wa-dropdown-item` element as a native Playwright locator. */
  readonly root: Locator;
  /**
   * Native locators for documented CSS parts; a locator may match zero or multiple elements.
   * @see https://webawesome.com/docs/components/dropdown-item/#css-parts
   */
  readonly parts;
  /** Finders for directly owned submenu items; discovery does not open the submenu. */
  readonly items: DropdownItemFinder;

  /** Creates a component wrapper for a `wa-dropdown-item` element locator. */
  constructor(root: Locator) {
    this.root = root;
    this.parts = {
      checkmark: root.locator(':scope > wa-icon[part~="checkmark"]'),
      icon: root.locator(':scope > [part~="icon"]'),
      label: root.locator(':scope > [part~="label"]'),
      details: root.locator(':scope > [part~="details"]'),
      submenu: root.locator(':scope > [part~="submenu"]'),
      submenuIcon: root.locator(':scope > wa-icon[part~="submenu-icon"]'),
    } as const;
    this.items = new DropdownItemFinder(
      root.locator('css:light=:scope > wa-dropdown-item[slot="submenu"]'),
    );
  }

  /** Clicks the item without opening its parent menu; events and dismissal remain native. */
  async click(options?: Parameters<Locator["click"]>[0]): Promise<void> {
    await this.root.click(options);
  }

  /** Checks a checkbox item if it is not already checked, without opening its parent menu. */
  async check(options?: Parameters<Locator["check"]>[0]): Promise<void> {
    await this.root.check(options);
  }

  /** Unchecks a checkbox item if it is not already unchecked, without opening its parent menu. */
  async uncheck(options?: Parameters<Locator["uncheck"]>[0]): Promise<void> {
    await this.root.uncheck(options);
  }

  /** Sets a checkbox item's checked state without opening its parent menu. */
  async setChecked(
    checked: boolean,
    options?: Parameters<Locator["setChecked"]>[1],
  ): Promise<void> {
    await this.root.setChecked(checked, options);
  }

  /** Clicks the item to open its submenu if it is not already open. */
  async openSubmenu(options?: Parameters<Locator["click"]>[0]): Promise<void> {
    if (
      !(await this.root.evaluate((el) => (el as WaDropdownItem).submenuOpen, undefined, options))
    ) {
      await this.root.click(options);
    }
  }

  /** Closes an open submenu with the arrow key for the owning dropdown's direction. */
  async closeSubmenu(options?: Parameters<Locator["press"]>[1]): Promise<void> {
    if (await this.root.evaluate((el) => (el as WaDropdownItem).submenuOpen, undefined, options)) {
      const direction = await this.root.evaluate(
        (el) =>
          (
            el.closest<HTMLElement>("wa-dropdown")!.dir ||
            el.ownerDocument.documentElement.dir ||
            "ltr"
          ).toLowerCase(),
        undefined,
        options,
      );
      await this.parts.submenu.press(direction === "rtl" ? "ArrowRight" : "ArrowLeft", options);
    }
  }
}

/** Finds directly owned `wa-dropdown-item` elements without opening the parent menu. */
export class DropdownItemFinder extends ComponentFinder<DropdownItemComponent> {
  /** Creates a `wa-dropdown-item` finder restricted to the supplied scope. */
  constructor(roots: Locator) {
    super(roots, (root) => new DropdownItemComponent(root));
  }

  /** Finds a directly owned `wa-dropdown-item` by its menuitem or menuitemcheckbox accessible name. */
  byName(name: TextMatch, options?: NameOptions): DropdownItemComponent {
    const page = this.roots.page();
    return new DropdownItemComponent(
      this.roots.and(
        page
          .getByRole("menuitem", { ...options, name })
          .or(page.getByRole("menuitemcheckbox", { ...options, name })),
      ),
    );
  }
}
