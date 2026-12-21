import type { Locator } from "@playwright/test";
import { ComponentFinder, type Scope } from "../locators.ts";
import { closeButtonSelector, ToastItemFinder, toastItemSelector } from "./toast-item.ts";

/**
 * Interacts with a Web Awesome toast stack and its directly owned items.
 *
 * @example
 * ```ts
 * const toast = wa(page).toast.byTestId("notifications");
 * await toast.items.byText("Changes saved", { exact: true }).dismiss();
 * ```
 */
export class ToastComponent {
  /** The `wa-toast` element as a native Playwright locator. */
  readonly root: Locator;
  /**
   * Native locator for the stack containing the item slot.
   * @see https://webawesome.com/docs/components/toast/#css-parts
   */
  readonly parts;
  /** Finders for directly owned items. */
  readonly items: ToastItemFinder;

  /** Creates a component wrapper for a `wa-toast` element locator. */
  constructor(root: Locator) {
    this.root = root;
    this.parts = { stack: root.locator(':scope > [part~="stack"]') } as const;
    this.items = new ToastItemFinder(root);
  }

  /**
   * Clicks the close buttons of notifications currently in this stack. Does nothing
   * for an empty stack and does not wait for removal or click later arrivals.
   */
  async dismissAll(options?: Parameters<Locator["click"]>[0]): Promise<void> {
    const stack = await this.root.elementHandle(options);
    try {
      // Handles ($$) pin the original buttons; locator.all() indexes can shift as toasts change.
      const buttons = await stack.$$(`${toastItemSelector} >> ${closeButtonSelector}`);
      try {
        for (const button of buttons) {
          try {
            await button.click(options);
          } catch (error) {
            // An auto-dismissed notification no longer needs a click.
            if (
              options?.signal?.aborted ||
              (await button.evaluate((element) => element.isConnected))
            ) {
              throw error;
            }
          }
        }
      } finally {
        await Promise.all(buttons.map((button) => button.dispose()));
      }
    } finally {
      await stack.dispose();
    }
  }
}

/** Finds Web Awesome toast stacks within a Playwright page, locator, or frame locator. */
export class ToastFinder extends ComponentFinder<ToastComponent> {
  /** Creates a `wa-toast` finder restricted to the supplied scope. */
  constructor(scope: Scope) {
    super(scope.locator("wa-toast"), (root) => new ToastComponent(root));
  }
}
