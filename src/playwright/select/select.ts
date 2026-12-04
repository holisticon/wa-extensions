import type WaOption from "@awesome.me/webawesome/dist/components/option/option.js";
import type WaSelect from "@awesome.me/webawesome/dist/components/select/select.js";
import { expect, type Locator } from "@playwright/test";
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
import { TagFinder } from "../tag/tag.ts";
import { OptionFinder } from "./option.ts";

type SelectOption = string | { value: string } | { label: string };

/**
 * Interacts with a Web Awesome select, its owned options, and its selection tags.
 *
 * @example
 * ```ts
 * await wa(page).select.byLabel("Country").selectOption({ label: "Germany" });
 * ```
 */
export class SelectComponent {
  /** The `wa-select` element as a native Playwright locator. */
  readonly root: Locator;
  /**
   * Native locators for documented CSS parts; a locator may match zero or multiple elements.
   * @see https://webawesome.com/docs/components/select/#css-parts
   */
  readonly parts;
  /** Finders for owned options, excluding nested selects; discovery does not open the select. */
  readonly options: OptionFinder;
  /** Finders for selection tags within this select. */
  readonly tags: TagFinder;

  /** Creates a component wrapper for a `wa-select` element locator. */
  constructor(root: Locator) {
    this.root = root;
    const combobox = part(root, "combobox");
    const tag = part(root, "tag");
    const tags = part(root, "tags");
    const tagRemoveButton = part(tag, "remove-button");
    this.parts = {
      clearButton: part(root, "clear-button"),
      combobox,
      displayInput: part(root, "display-input"),
      end: combobox.locator(':scope > [part~="end"]'),
      expandIcon: part(root, "expand-icon"),
      formControl: part(root, "form-control"),
      formControlInput: part(root, "form-control-input"),
      formControlLabel: part(root, "form-control-label"),
      hint: part(root, "hint"),
      listbox: part(root, "listbox"),
      start: combobox.locator(':scope > [part~="start"]'),
      tag,
      tag__content: part(tag, "content"),
      tag__removeButton: tagRemoveButton,
      tag__removeButton__button: part(tagRemoveButton, "button"),
      tags,
    } as const;
    // Light-DOM options belong to this select, excluding any nested select's options.
    this.options = new OptionFinder(
      root.locator("css:light=:scope wa-option:not(:scope wa-select wa-option)"),
    );
    this.tags = new TagFinder(tags, tags.locator(":scope wa-tag:not(:scope wa-tag wa-tag)"));
  }

  /** Opens the select with the keyboard if needed and waits for its listbox to become visible. */
  async open(options?: TimeoutOptions): Promise<void> {
    await this.setOpen(true, options);
  }

  /** Closes the select with Escape if needed and waits for its listbox to become hidden. */
  async close(options?: TimeoutOptions): Promise<void> {
    await this.setOpen(false, options);
  }

  /** Clicks the clear button if a selection exists; requires a clearable select. */
  async clear(options?: TimeoutOptions): Promise<void> {
    if ((await this.values(options)).length === 0) {
      return;
    }
    await this.parts.clearButton.click(options);
  }

  /**
   * Replaces the selection by clicking options matched by value or exact Web Awesome label.
   * Opens the select as needed and closes it after selection. An empty selection uses the clear button.
   *
   * @example
   * ```ts
   * const countries = wa(page).select.byLabel("Countries");
   * await countries.selectOption(["de", { label: "France" }]);
   * ```
   */
  async selectOption(
    option: SelectOption | readonly SelectOption[],
    options?: TimeoutOptions,
  ): Promise<string[]> {
    const requested: readonly SelectOption[] = Array.isArray(option)
      ? option
      : [option as SelectOption];
    const multiple = await this.root.evaluate(
      (el) => (el as WaSelect).multiple,
      undefined,
      options,
    );
    if (!multiple && requested.length > 1) {
      throw new Error("A single wa-select cannot select more than one option");
    }
    if (requested.length === 0) {
      await this.clear(options);
      return [];
    }

    await this.setOpen(true, options);
    const values: string[] = [];
    // Resolve requested values before replacing the selection.
    for (const choice of requested) {
      const target = await this.resolveOption(choice, options);
      const value = await target.evaluate((el) => (el as WaOption).value, undefined, options);
      if (!values.includes(value)) {
        values.push(value);
      }
    }

    if (multiple) {
      const selected = await this.optionsLocator().evaluateAll((elements) =>
        elements.filter((el) => (el as WaOption).selected).map((el) => (el as WaOption).value),
      );
      for (const value of selected) {
        if (!values.includes(value)) {
          await this.optionLocator({ value }).click(options);
        }
      }
    }

    for (const value of values) {
      const target = this.optionLocator({ value });
      if (!(await target.evaluate((el) => (el as WaOption).selected, undefined, options))) {
        await target.click(options);
      }
    }

    await this.setOpen(false, options);
    return this.values(options);
  }

  private optionsLocator(): Locator {
    return this.root.locator("css:light=:scope wa-option:not(:scope wa-select wa-option)");
  }

  private optionLocator(choice: string | { value: string }): Locator {
    const value = typeof choice === "string" ? choice : choice.value;
    return this.optionsLocator().and(this.root.page().locator(`[value=${cssString(value)}]`));
  }

  private async resolveOption(choice: SelectOption, options?: TimeoutOptions): Promise<Locator> {
    if (typeof choice === "string" || "value" in choice) {
      return this.optionLocator(choice);
    }
    // Read the public label property: it supports slotted markup and property-only overrides.
    let values: string[] = [];
    await expect
      .poll(async () => {
        values = await this.optionsLocator().evaluateAll(
          (elements, label) =>
            elements
              .filter((el) => (el as WaOption).label === label)
              .map((el) => (el as WaOption).value),
          choice.label,
        );
        return values.length;
      }, options)
      .toBeGreaterThan(0);
    if (values.length > 1) {
      throw new Error(
        `strict mode violation: multiple wa-option elements have label ${JSON.stringify(choice.label)}`,
      );
    }
    return this.optionLocator({ value: values[0]! });
  }

  private async values(options?: TimeoutOptions): Promise<string[]> {
    return this.root.evaluate(
      (el) => {
        const value = (el as WaSelect).value;
        return value == null ? [] : Array.isArray(value) ? value : [value];
      },
      undefined,
      options,
    );
  }

  private async setOpen(open: boolean, options?: TimeoutOptions): Promise<void> {
    if ((await this.root.evaluate((el) => (el as WaSelect).open, undefined, options)) !== open) {
      // Multi-select tags can cover the input's pointer target. Use the supported keyboard path.
      await this.parts.displayInput.press(open ? "ArrowDown" : "Escape", options);
    }
    await this.parts.listbox.waitFor({ state: open ? "visible" : "hidden", ...options });
  }
}

/** Finds `wa-select` elements within a Playwright page, locator, or frame locator. */
export class SelectFinder extends ComponentFinder<SelectComponent> {
  /** Creates a `wa-select` finder restricted to the supplied scope. */
  constructor(scope: Scope) {
    super(scope.locator("wa-select"), (root) => new SelectComponent(root));
  }

  /** Finds a `wa-select` by its combobox's accessible name. */
  byName(name: TextMatch, options?: NameOptions): SelectComponent {
    return this.byControl(this.roots.page().getByRole("combobox", { ...options, name }));
  }

  /** Finds a `wa-select` by its associated label. */
  byLabel(text: TextMatch, options?: TextOptions): SelectComponent {
    return this.byControl(this.roots.page().getByLabel(text, options));
  }

  /** Finds a `wa-select` by its input's placeholder. */
  byPlaceholder(text: TextMatch, options?: TextOptions): SelectComponent {
    return this.byControl(this.roots.page().getByPlaceholder(text, options));
  }

  private byControl(match: Locator): SelectComponent {
    return new SelectComponent(this.roots.filter({ has: match }));
  }
}
