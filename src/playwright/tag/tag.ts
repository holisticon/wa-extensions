import type { Locator } from "@playwright/test";
import { ComponentFinder, part, type Scope } from "../locators.ts";

/**
 * Interacts with a Web Awesome tag through native Playwright locators.
 *
 * @example
 * ```ts
 * await wa(page).tag.byText("Draft", { exact: true }).remove();
 * ```
 */
export class TagComponent {
  /** The `wa-tag` element as a native Playwright locator. */
  readonly root: Locator;
  /**
   * Native locators for documented CSS parts; a locator may match zero or multiple elements.
   * @see https://webawesome.com/docs/components/tag/#css-parts
   */
  readonly parts;

  /** Creates a component wrapper for a `wa-tag` element locator. */
  constructor(root: Locator) {
    this.root = root;
    const removeButton = part(root, "remove-button");
    this.parts = {
      content: part(root, "content"),
      removeButton,
      removeButton__button: part(removeButton, "button"),
    } as const;
  }

  /** Clicks the remove button on a removable tag. */
  async remove(options?: Parameters<Locator["click"]>[0]): Promise<void> {
    await this.parts.removeButton__button.click(options);
  }
}

/** Finds `wa-tag` elements within a Playwright page, locator, or frame locator. */
export class TagFinder extends ComponentFinder<TagComponent> {
  /** Creates a `wa-tag` finder restricted to the supplied scope. */
  constructor(scope: Scope, roots = scope.locator("wa-tag")) {
    super(roots, (root) => new TagComponent(root));
  }
}
