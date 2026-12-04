import type { Locator } from "@playwright/test";
import {
  ComponentFinder,
  part,
  type NameOptions,
  type Scope,
  type TextMatch,
  type TextOptions,
} from "../locators.ts";

/**
 * Interacts with a Web Awesome checkbox through native Playwright locators.
 *
 * @example
 * ```ts
 * await wa(page).checkbox.byLabel("Accept terms").check();
 * ```
 */
export class CheckboxComponent {
  /** The `wa-checkbox` element as a native Playwright locator. */
  readonly root: Locator;
  /**
   * Native locators for documented CSS parts; a locator may match zero or multiple elements.
   * @see https://webawesome.com/docs/components/checkbox/#css-parts
   */
  readonly parts;

  /** Creates a component wrapper for a `wa-checkbox` element locator. */
  constructor(root: Locator) {
    this.root = root;
    this.parts = {
      checkbox: part(root, "checkbox"),
      control: part(root, "control"),
      checkedIcon: part(root, "control").locator(':scope > wa-icon[part~="checked-icon"]'),
      indeterminateIcon: part(root, "control").locator(
        ':scope > wa-icon[part~="indeterminate-icon"]',
      ),
      label: part(root, "label"),
      hint: part(root, "hint"),
    } as const;
  }

  /** Checks the checkbox if it is not already checked. */
  async check(options?: Parameters<Locator["check"]>[0]): Promise<void> {
    await this.parts.checkbox.check(options);
  }

  /** Unchecks the checkbox if it is not already unchecked. */
  async uncheck(options?: Parameters<Locator["uncheck"]>[0]): Promise<void> {
    await this.parts.checkbox.uncheck(options);
  }

  /** Sets the checkbox's checked state using Playwright's native checked-state action. */
  async setChecked(
    checked: boolean,
    options?: Parameters<Locator["setChecked"]>[1],
  ): Promise<void> {
    await this.parts.checkbox.setChecked(checked, options);
  }
}

/** Finds `wa-checkbox` elements within a Playwright page, locator, or frame locator. */
export class CheckboxFinder extends ComponentFinder<CheckboxComponent> {
  /** Creates a `wa-checkbox` finder restricted to the supplied scope. */
  constructor(scope: Scope) {
    super(scope.locator("wa-checkbox"), (root) => new CheckboxComponent(root));
  }

  /** Finds a `wa-checkbox` by its checkbox control's accessible name. */
  byName(name: TextMatch, options?: NameOptions): CheckboxComponent {
    return new CheckboxComponent(
      this.roots.filter({ has: this.roots.page().getByRole("checkbox", { ...options, name }) }),
    );
  }

  /** Finds a `wa-checkbox` by its associated label. */
  byLabel(text: TextMatch, options?: TextOptions): CheckboxComponent {
    return new CheckboxComponent(
      this.roots.filter({ has: this.roots.page().getByLabel(text, options) }),
    );
  }
}
