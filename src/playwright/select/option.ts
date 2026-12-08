import type { Locator } from "@playwright/test";
import { ComponentFinder, part, type NameOptions, type TextMatch } from "../locators.ts";

/**
 * Interacts with a Web Awesome option within its owning select.
 *
 * @example
 * ```ts
 * const country = wa(page).select.byLabel("Country");
 * await country.open();
 * await country.options.byName("Germany", { exact: true }).click();
 * ```
 */
export class OptionComponent {
  /** The `wa-option` element as a native Playwright locator. */
  readonly root: Locator;
  /**
   * Native locators for documented CSS parts; a locator may match zero or multiple elements.
   * @see https://webawesome.com/docs/components/option/#css-parts
   */
  readonly parts;

  /** Creates a component wrapper for a `wa-option` element locator. */
  constructor(root: Locator) {
    this.root = root;
    this.parts = {
      checkedIcon: part(root, "checked-icon"),
      start: part(root, "start"),
      label: part(root, "label"),
      end: part(root, "end"),
    } as const;
  }

  /** Clicks the option without opening its parent select. */
  async click(options?: Parameters<Locator["click"]>[0]): Promise<void> {
    await this.root.click(options);
  }
}

/** Finds `wa-option` elements owned by the select without opening it. */
export class OptionFinder extends ComponentFinder<OptionComponent> {
  /** Creates a `wa-option` finder restricted to the supplied scope. */
  constructor(roots: Locator) {
    super(roots, (root) => new OptionComponent(root));
  }

  /** Finds an owned `wa-option` by its accessible name. */
  byName(name: TextMatch, options?: NameOptions): OptionComponent {
    return new OptionComponent(
      this.roots.and(this.roots.page().getByRole("option", { ...options, name })),
    );
  }
}
