import type { Locator } from "@playwright/test";
import {
  ComponentFinder,
  part,
  type NameOptions,
  type Scope,
  type TextMatch,
} from "../locators.ts";

/**
 * Interacts with a Web Awesome button or link through native Playwright locators.
 *
 * @example
 * ```ts
 * await wa(page).button.byName("Save").click();
 * ```
 */
export class ButtonComponent {
  /** The `wa-button` element as a native Playwright locator. */
  readonly root: Locator;
  /**
   * Native locators for documented CSS parts; a locator may match zero or multiple elements.
   * @see https://webawesome.com/docs/components/button/#css-parts
   */
  readonly parts;

  /** Creates a component wrapper for a `wa-button` element locator. */
  constructor(root: Locator) {
    this.root = root;
    this.parts = {
      button: part(root, "button"),
      label: part(root, "label"),
      start: part(root, "start"),
      end: part(root, "end"),
      caret: part(root, "caret"),
      spinner: root.locator('wa-spinner[part~="spinner"]'),
    } as const;
  }

  /** Clicks the internal button or link using Playwright's native click behavior. */
  async click(options?: Parameters<Locator["click"]>[0]): Promise<void> {
    await this.parts.button.click(options);
  }
}

/** Finds `wa-button` elements within a Playwright page, locator, or frame locator. */
export class ButtonFinder extends ComponentFinder<ButtonComponent> {
  /** Creates a `wa-button` finder restricted to the supplied scope. */
  constructor(scope: Scope) {
    super(scope.locator("wa-button"), (root) => new ButtonComponent(root));
  }

  /** Finds a `wa-button` by its button or link's accessible name. */
  byName(name: TextMatch, options?: NameOptions): ButtonComponent {
    const page = this.roots.page();
    const control = page
      .getByRole("button", { ...options, name })
      .or(page.getByRole("link", { ...options, name }))
      .and(page.locator('[part~="button"]'));
    return new ButtonComponent(this.roots.filter({ has: control }));
  }
}
