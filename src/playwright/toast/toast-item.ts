import type { Locator } from "@playwright/test";
import { ComponentFinder } from "../locators.ts";

export const toastItemSelector = ":scope > wa-toast-item";
export const closeButtonSelector = ':scope > [part~="toast-item"] > [part~="close-button"]';

/**
 * Interacts with a Web Awesome notification within its owning toast stack.
 *
 * @example
 * ```ts
 * const notifications = wa(page).toast.byTestId("notifications");
 * await page.getByRole("button", { name: "Save draft" }).click();
 * const draftSaved = notifications.items.byText("Saved as draft", { exact: true });
 * await draftSaved.dismiss();
 * await expect(draftSaved.root).toHaveCount(0);
 * ```
 */
export class ToastItemComponent {
  /** The `wa-toast-item` element as a native Playwright locator. */
  readonly root: Locator;
  /**
   * Native locators for the message container and close button.
   * @see https://webawesome.com/docs/components/toast-item/#css-parts
   */
  readonly parts;

  /** Creates a component wrapper for a `wa-toast-item` element locator. */
  constructor(root: Locator) {
    this.root = root;
    this.parts = {
      content: root.locator(':scope > [part~="toast-item"] > [part~="content"]'),
      closeButton: root.locator(closeButtonSelector),
    } as const;
  }

  /** Clicks the notification's close button without waiting for its removal. */
  async dismiss(options?: Parameters<Locator["click"]>[0]): Promise<void> {
    await this.parts.closeButton.click(options);
  }
}

/** Finds notifications directly owned by a Web Awesome toast stack. */
export class ToastItemFinder extends ComponentFinder<ToastItemComponent> {
  /** Creates a finder for the supplied toast stack's direct items. */
  constructor(stack: Locator) {
    super(stack.locator(toastItemSelector), (root) => new ToastItemComponent(root));
  }
}
