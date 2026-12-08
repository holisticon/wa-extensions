import type WaDialog from "@awesome.me/webawesome/dist/components/dialog/dialog.js";
import type { Locator } from "@playwright/test";
import { lightDismiss, type LightDismissOptions } from "../light-dismiss.ts";
import {
  ComponentFinder,
  part,
  type NameOptions,
  type Scope,
  type TextMatch,
  type TextOptions,
} from "../locators.ts";

type CloseOptions =
  | ({ via?: "escape" } & NonNullable<Parameters<Locator["press"]>[1]>)
  | ({ via: "close-button" } & NonNullable<Parameters<Locator["click"]>[0]>)
  | ({ via: "light-dismiss" } & LightDismissOptions);

/**
 * Interacts with a Web Awesome dialog opened through the application's trigger.
 *
 * @example
 * ```ts
 * await wa(page).button.byName("Edit profile").click();
 * await wa(page).dialog.byName("Edit profile").close();
 * ```
 */
export class DialogComponent {
  /** The `wa-dialog` element as a native Playwright locator. */
  readonly root: Locator;
  /**
   * Native locators for documented CSS parts; a locator may match zero or multiple elements.
   * @see https://webawesome.com/docs/components/dialog/#css-parts
   */
  readonly parts;

  /** Creates a component wrapper for a `wa-dialog` element locator. */
  constructor(root: Locator) {
    this.root = root;
    const dialog = root.locator(':scope > dialog[part~="dialog"]');
    const header = dialog.locator(':scope > [part~="header"]');
    const headerActions = part(header, "header-actions");
    const closeButton = headerActions.locator(':scope > wa-button[part~="close-button"]');
    this.parts = {
      dialog,
      header,
      title: part(header, "title"),
      headerActions,
      closeButton,
      closeButton__button: part(closeButton, "button"),
      body: dialog.locator(':scope > [part~="body"]'),
      footer: dialog.locator(':scope > [part~="footer"]'),
    } as const;
  }

  /**
   * Requests dismissal with Escape by default, the header close button, or an outside click.
   * Leaves closed dialogs unchanged and preserves canceled dismissal and native overlay behavior.
   * The close button requires a header. Outside clicks require `light-dismiss` and viewport space.
   *
   * @example
   * ```ts
   * await wa(page).dialog.byTestId("editor").close({ via: "close-button" });
   * ```
   */
  async close(options: CloseOptions = {}): Promise<void> {
    if (!(await this.root.evaluate((el) => (el as WaDialog).open, undefined, options))) {
      return;
    }
    const { via = "escape", ...actionOptions } = options;
    switch (via) {
      case "escape":
        await this.parts.dialog.press("Escape", actionOptions);
        break;
      case "close-button":
        await this.parts.closeButton__button.click(actionOptions);
        break;
      case "light-dismiss":
        await lightDismiss(this.parts.dialog, actionOptions);
        break;
    }
  }
}

/** Finds `wa-dialog` elements within a Playwright page, locator, or frame locator. */
export class DialogFinder extends ComponentFinder<DialogComponent> {
  /** Creates a `wa-dialog` finder restricted to the supplied scope. */
  constructor(scope: Scope) {
    super(scope.locator("wa-dialog"), (root) => new DialogComponent(root));
  }

  /** Finds a `wa-dialog` by its dialog's accessible name. */
  byName(name: TextMatch, options?: NameOptions): DialogComponent {
    return this.byControl(this.roots.page().getByRole("dialog", { ...options, name }));
  }

  /** Finds a `wa-dialog` by its associated label. */
  byLabel(text: TextMatch, options?: TextOptions): DialogComponent {
    return this.byControl(this.roots.page().getByLabel(text, options));
  }

  private byControl(match: Locator): DialogComponent {
    return new DialogComponent(
      this.roots.filter({
        has: this.roots.page().locator(':scope > dialog[part~="dialog"]').and(match),
      }),
    );
  }
}
