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
 * Interacts with a Web Awesome input through native Playwright locators.
 *
 * @example
 * ```ts
 * await wa(page).input.byLabel("Email").fill("alex@example.com");
 * ```
 */
export class InputComponent {
  /** The `wa-input` element as a native Playwright locator. */
  readonly root: Locator;
  /**
   * Native locators for documented CSS parts; a locator may match zero or multiple elements.
   * @see https://webawesome.com/docs/components/input/#css-parts
   */
  readonly parts;

  /** Creates a component wrapper for a `wa-input` element locator. */
  constructor(root: Locator) {
    this.root = root;
    this.parts = {
      input: part(root, "input"),
      inputWrapper: part(root, "input-wrapper"),
      formControlLabel: part(root, "form-control-label"),
      hint: part(root, "hint"),
      start: part(root, "start"),
      end: part(root, "end"),
      clearButton: part(root, "clear-button"),
      passwordToggleButton: part(root, "password-toggle-button"),
    } as const;
  }

  /** Replaces the input's value using Playwright's native fill behavior. */
  async fill(value: string, options?: Parameters<Locator["fill"]>[1]): Promise<void> {
    await this.parts.input.fill(value, options);
  }

  /** Clears the input by editing its value, without clicking the clear button or emitting `wa-clear`. */
  async clear(options?: Parameters<Locator["clear"]>[0]): Promise<void> {
    await this.parts.input.clear(options);
  }
}

/** Finds `wa-input` elements within a Playwright page, locator, or frame locator. */
export class InputFinder extends ComponentFinder<InputComponent> {
  /** Creates a `wa-input` finder restricted to the supplied scope. */
  constructor(scope: Scope) {
    super(scope.locator("wa-input"), (root) => new InputComponent(root));
  }

  /**
   * Finds a `wa-input` by its textbox, searchbox, or spinbutton's accessible name, not its form `name`.
   */
  byName(name: TextMatch, options?: NameOptions): InputComponent {
    const page = this.roots.page();
    const roles = page
      .getByRole("textbox", { ...options, name })
      .or(page.getByRole("searchbox", { ...options, name }))
      .or(page.getByRole("spinbutton", { ...options, name }));
    return this.byControl(roles);
  }

  /** Finds a `wa-input` by its associated label. */
  byLabel(text: TextMatch, options?: TextOptions): InputComponent {
    return this.byControl(this.roots.page().getByLabel(text, options));
  }

  /** Finds a `wa-input` by its input's placeholder. */
  byPlaceholder(text: TextMatch, options?: TextOptions): InputComponent {
    return this.byControl(this.roots.page().getByPlaceholder(text, options));
  }

  private byControl(match: Locator): InputComponent {
    return new InputComponent(this.roots.filter({ has: match }));
  }
}
