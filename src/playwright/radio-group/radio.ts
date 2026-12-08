import type { Locator } from "@playwright/test";
import {
  ComponentFinder,
  part,
  type NameOptions,
  type TextMatch,
  type TextOptions,
} from "../locators.ts";

/**
 * Interacts with a Web Awesome radio within its owning group.
 *
 * @example
 * ```ts
 * await wa(page).radioGroup.byName("Delivery").radios.byName("Express").check();
 * ```
 */
export class RadioComponent {
  /** The `wa-radio` element as a native Playwright locator. */
  readonly root: Locator;
  /**
   * Native locators for documented CSS parts; a locator may match zero or multiple elements.
   * @see https://webawesome.com/docs/components/radio/#css-parts
   */
  readonly parts;

  /** Creates a component wrapper for a `wa-radio` element locator. */
  constructor(root: Locator) {
    this.root = root;
    this.parts = {
      control: part(root, "control"),
      checkedIcon: part(root, "checked-icon"),
      label: part(root, "label"),
    } as const;
  }

  /** Checks the radio if it is not already checked. */
  async check(options?: Parameters<Locator["check"]>[0]): Promise<void> {
    await this.root.check(options);
  }
}

/** Finds `wa-radio` elements owned by the radio group without interacting with it. */
export class RadioFinder extends ComponentFinder<RadioComponent> {
  /** Creates a `wa-radio` finder restricted to the supplied scope. */
  constructor(roots: Locator) {
    super(roots, (root) => new RadioComponent(root));
  }

  /** Finds an owned `wa-radio` by its accessible name. */
  byName(name: TextMatch, options?: NameOptions): RadioComponent {
    return new RadioComponent(
      this.roots.and(this.roots.page().getByRole("radio", { ...options, name })),
    );
  }

  /** Finds a `wa-radio` by its associated label. */
  byLabel(text: TextMatch, options?: TextOptions): RadioComponent {
    return new RadioComponent(this.roots.and(this.roots.page().getByLabel(text, options)));
  }
}
