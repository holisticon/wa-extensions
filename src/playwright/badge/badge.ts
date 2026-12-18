import type { Locator } from "@playwright/test";
import { ComponentFinder, part, type Scope } from "../locators.ts";

/**
 * Exposes a Web Awesome badge through native Playwright locators.
 *
 * @example
 * ```ts
 * const badge = wa(page).badge.byText("New", { exact: true });
 * await expect(badge.root).toBeVisible();
 * ```
 */
export class BadgeComponent {
  /** The `wa-badge` element as a native Playwright locator. */
  readonly root: Locator;
  /**
   * Native locators for documented CSS parts; a locator may match zero or multiple elements.
   * @see https://webawesome.com/docs/components/badge/#css-parts
   */
  readonly parts;

  /** Creates a component wrapper for a `wa-badge` element locator. */
  constructor(root: Locator) {
    this.root = root;
    this.parts = {
      badge: part(root, "badge"),
      start: part(root, "start"),
      end: part(root, "end"),
    } as const;
  }
}

/** Finds `wa-badge` elements within a Playwright page, locator, or frame locator. */
export class BadgeFinder extends ComponentFinder<BadgeComponent> {
  /** Creates a `wa-badge` finder restricted to the supplied scope. */
  constructor(scope: Scope) {
    super(scope.locator("wa-badge"), (root) => new BadgeComponent(root));
  }
}
