import type { Locator } from "@playwright/test";
import {
  ComponentFinder,
  cssString,
  part,
  type NameOptions,
  type Scope,
  type TextMatch,
  type TextOptions,
  type TimeoutOptions,
} from "../locators.ts";
import { RadioComponent, RadioFinder } from "./radio.ts";

type RadioOption = string | { value: string } | { label: string };

/**
 * Interacts with a Web Awesome radio group and its owned radios.
 *
 * @example
 * ```ts
 * await wa(page).radioGroup.byName("Delivery").selectOption({ label: "Express" });
 * ```
 */
export class RadioGroupComponent {
  /** The `wa-radio-group` element as a native Playwright locator. */
  readonly root: Locator;
  /**
   * Native locators for documented CSS parts; a locator may match zero or multiple elements.
   * @see https://webawesome.com/docs/components/radio-group/#css-parts
   */
  readonly parts;
  /** Finders for owned radios, excluding radios in nested groups. */
  readonly radios: RadioFinder;
  private readonly radioRoots: Locator;

  /** Creates a component wrapper for a `wa-radio-group` element locator. */
  constructor(root: Locator) {
    this.root = root;
    this.parts = {
      formControl: part(root, "form-control"),
      formControlLabel: part(root, "form-control-label"),
      formControlInput: part(root, "form-control-input"),
      hint: part(root, "hint"),
    } as const;
    this.radioRoots = root.locator("css:light=:scope wa-radio:not(:scope wa-radio-group wa-radio)");
    this.radios = new RadioFinder(this.radioRoots);
  }

  /**
   * Checks a radio by value or exact accessible name without changing other groups.
   *
   * @example
   * ```ts
   * const delivery = wa(page).radioGroup.byName("Delivery");
   * await delivery.selectOption("express");
   * await delivery.selectOption({ label: "Standard" });
   * ```
   */
  async selectOption(selection: RadioOption, options?: TimeoutOptions): Promise<void> {
    const radio =
      typeof selection !== "string" && "label" in selection
        ? this.radios.byName(selection.label, { exact: true })
        : new RadioComponent(
            this.radioRoots.and(
              this.root
                .page()
                .locator(
                  `[value=${cssString(typeof selection === "string" ? selection : selection.value)}]`,
                ),
            ),
          );
    await radio.check(options);
  }
}

/** Finds `wa-radio-group` elements within a Playwright page, locator, or frame locator. */
export class RadioGroupFinder extends ComponentFinder<RadioGroupComponent> {
  /** Creates a `wa-radio-group` finder restricted to the supplied scope. */
  constructor(scope: Scope) {
    super(scope.locator("wa-radio-group"), (root) => new RadioGroupComponent(root));
  }

  /** Finds a `wa-radio-group` by its accessible name. */
  byName(name: TextMatch, options?: NameOptions): RadioGroupComponent {
    return this.byControl(this.roots.page().getByRole("radiogroup", { ...options, name }));
  }

  /** Finds a `wa-radio-group` by its associated label. */
  byLabel(text: TextMatch, options?: TextOptions): RadioGroupComponent {
    return this.byControl(this.roots.page().getByLabel(text, options));
  }

  private byControl(match: Locator): RadioGroupComponent {
    return new RadioGroupComponent(this.roots.filter({ has: match }));
  }
}
