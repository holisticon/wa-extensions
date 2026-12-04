import type WaPopover from "@awesome.me/webawesome/dist/components/popover/popover.js";
import type { Locator } from "@playwright/test";
import { ButtonComponent } from "../button/button.ts";
import { lightDismiss, type LightDismissOptions } from "../light-dismiss.ts";
import { ComponentFinder, cssString, part, type Scope, type TimeoutOptions } from "../locators.ts";

type CloseOptions =
  | ({ via?: "escape" } & NonNullable<Parameters<Locator["press"]>[1]>)
  | ({ via: "trigger" } & NonNullable<Parameters<Locator["click"]>[0]>)
  | ({ via: "light-dismiss" } & LightDismissOptions);

/**
 * Interacts with a Web Awesome popover opened through the application's trigger.
 *
 * @example
 * ```ts
 * await wa(page).button.byName("Show details").click();
 * await wa(page).popover.byTestId("details").close({ via: "trigger" });
 * ```
 */
export class PopoverComponent {
  /** The `wa-popover` element as a native Playwright locator. */
  readonly root: Locator;
  /**
   * Native locators for documented CSS parts; a locator may match zero or multiple elements.
   * @see https://webawesome.com/docs/components/popover/#css-parts
   */
  readonly parts;

  /** Creates a component wrapper for a `wa-popover` element locator. */
  constructor(root: Locator) {
    this.root = root;
    const dialog = root.locator(':scope > dialog[part~="dialog"]');
    const popup = dialog.locator(':scope > wa-popup[part~="popup"]');
    this.parts = {
      dialog,
      body: popup.locator(':scope > [part~="body"]'),
      popup,
      popup__popup: part(popup, "popup"),
      popup__arrow: part(popup, "arrow"),
    } as const;
  }

  /**
   * Requests dismissal with Escape by default, the associated trigger, or an outside click.
   * Leaves already-closed popovers unchanged and preserves canceled dismissal without a fallback.
   * Outside clicks require space outside the panel and trigger and can activate underlying content.
   * Trigger dismissal clicks the anchor referenced by `for` in the same document or shadow root.
   *
   * @example
   * ```ts
   * await wa(page).popover.byTestId("details").close({ via: "trigger" });
   * ```
   */
  async close(options: CloseOptions = {}): Promise<void> {
    if (!(await this.root.evaluate((el) => (el as WaPopover).open, undefined, options))) {
      return;
    }
    const { via = "escape", ...actionOptions } = options;
    switch (via) {
      case "escape":
        await this.parts.dialog.press("Escape", actionOptions);
        break;
      case "trigger": {
        const anchor = await this.anchor(options);
        const control = anchor
          .locator("xpath=self::*[not(self::wa-button)]")
          .or(new ButtonComponent(anchor.locator("xpath=self::wa-button")).parts.button);
        await control.click(actionOptions);
        break;
      }
      case "light-dismiss":
        await lightDismiss(this.parts.popup__popup, actionOptions, [await this.anchor(options)]);
        break;
    }
  }

  private async anchor(options?: TimeoutOptions): Promise<Locator> {
    const id = (await this.root.getAttribute("for", options)) ?? "";
    const literal = id.includes('"')
      ? `concat(${id
          .split('"')
          .map((chunk) => `"${chunk}"`)
          .join(`, '"', `)})`
      : `"${id}"`;
    // XPath stays within the host's document or shadow tree, including sibling anchors.
    return this.root.locator(`xpath=ancestor-or-self::node()[last()]//*[@id=${literal}]`);
  }
}

/** Finds `wa-popover` elements within a Playwright page, locator, or frame locator. */
export class PopoverFinder extends ComponentFinder<PopoverComponent> {
  /** Creates a `wa-popover` finder restricted to the supplied scope. */
  constructor(scope: Scope) {
    super(scope.locator("wa-popover"), (root) => new PopoverComponent(root));
  }

  /**
   * Finds a `wa-popover` by reading the supplied trigger element's current ID.
   * Captures that ID without clicking the trigger or opening the popover; its locator remains lazy.
   */
  async byTrigger(
    trigger: Locator,
    options?: Parameters<Locator["getAttribute"]>[1],
  ): Promise<PopoverComponent> {
    const id = await trigger.getAttribute("id", options);
    if (!id) {
      throw new Error("The popover trigger must have a nonempty id attribute.");
    }
    return new PopoverComponent(
      this.roots.and(this.roots.page().locator(`[for=${cssString(id)}]`)),
    );
  }
}
