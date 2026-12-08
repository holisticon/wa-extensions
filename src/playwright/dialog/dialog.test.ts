import { wa } from "../../../exports/playwright.ts";
import { expect, test } from "../../../test/test.ts";
import type * as stories from "./dialog.story.ts";

for (const via of ["escape", "close-button", "light-dismiss"] as const) {
  test(`requests dialog dismissal via ${via}`, async ({ mount }) => {
    const root = await mount<typeof stories.Default>("playwright/dialog/dialog/Default", {
      lightDismiss: true,
    });
    const dialog = wa(root).dialog.byTestId("editor");

    await dialog.close({ via });

    for (let cycle = 0; cycle < 2; cycle++) {
      await wa(root).button.byName("Open editor").click();

      await expect(dialog.parts.dialog).toBeVisible();

      await dialog.close({ via, timeout: 2_000 });

      await expect(dialog.parts.dialog).toBeHidden();

      await dialog.close({ via });
    }

    await expect(root.getByTestId("events")).toHaveAttribute(
      "data-header-close",
      String(via === "close-button"),
    );
  });

  test(`preserves canceled dialog dismissal via ${via}`, async ({ mount }) => {
    const root = await mount<typeof stories.Default>("playwright/dialog/dialog/Default", {
      lightDismiss: true,
      preventHide: true,
    });

    await wa(root).button.byName("Open editor").click();

    const dialog = wa(root).dialog.byTestId("editor");

    await dialog.close({ via });

    await expect(root.getByTestId("events")).toHaveAttribute("data-hide-source", /.+/);
    await expect(dialog.root).toHaveJSProperty("open", true);
    await expect(dialog.parts.dialog).toBeVisible();
  });
}

test("light dismissal does not fall back when disabled", async ({ mount }) => {
  const root = await mount("playwright/dialog/dialog/Default");

  await wa(root).button.byName("Open editor").click();

  const dialog = wa(root).dialog.byTestId("editor");

  await dialog.close({ via: "light-dismiss" });

  await expect(dialog.parts.dialog).toBeVisible();
  await expect(dialog.root).toHaveJSProperty("open", true);
});

test("light dismissal reports missing outside space without falling back", async ({ mount }) => {
  const root = await mount("playwright/dialog/dialog/FullViewport");

  await wa(root).button.byName("Open editor").click();

  const dialog = wa(root).dialog.byTestId("editor");

  await expect(dialog.parts.dialog).toBeVisible();
  await expect(dialog.close({ via: "light-dismiss" })).rejects.toThrow(/No viewport space/);
  await expect(dialog.root).toHaveJSProperty("open", true);
});

test("missing header close buttons retain native timeouts without falling back", async ({
  mount,
}) => {
  const root = await mount<typeof stories.Default>("playwright/dialog/dialog/Default", {
    withoutHeader: true,
  });

  await wa(root).button.byName("Open editor").click();

  const dialog = wa(root).dialog.byTestId("editor");

  await expect(dialog.close({ via: "close-button", timeout: 100 })).rejects.toThrow(/Timeout/);
  await expect(dialog.parts.dialog).toBeVisible();
});

test("discovers dialog hosts using native names, labels, text, titles and test IDs", async ({
  mount,
}) => {
  const root = await mount("playwright/dialog/dialog/Default");
  const hidden = wa(root).dialog.byName("Edit profile", { exact: true, includeHidden: true });

  await expect(hidden.root).toHaveCount(
    await root.getByRole("dialog", { name: "Edit profile", includeHidden: true }).count(),
  );

  await wa(root).button.byName("Open editor").click();

  for (const dialog of [
    wa(root).dialog.byName(/edit profile/i),
    wa(root).dialog.byLabel("Edit profile"),
    wa(root).dialog.byTestId("editor"),
    wa(root).dialog.byTitle("Profile editor"),
    wa(root).dialog.byText("Profile details", { exact: true }),
    wa(root).dialog.from(root.locator("wa-dialog")),
  ]) {
    await expect(dialog.root).toHaveAttribute("id", "profile");
  }

  await expect(wa(root).dialog.byName("Edit", { exact: true }).root).toHaveCount(0);
  await expect(wa(root).dialog.byName("Display name").root).toHaveCount(0);
});

test("exposes documented and forwarded parts and scopes existing form helpers", async ({
  mount,
}) => {
  const root = await mount("playwright/dialog/dialog/Default");

  await wa(root).button.byName("Open editor").click();

  const dialog = wa(root).dialog.byName("Edit profile");

  for (const name of [
    "dialog",
    "header",
    "title",
    "headerActions",
    "closeButton",
    "closeButton__button",
    "body",
    "footer",
  ] as const) {
    await expect(dialog.parts[name]).toHaveCount(1);
  }

  await expect(dialog.parts.title).toHaveText("Edit profile");

  await wa(dialog.root).input.byLabel("Display name").fill("Marvin");

  await expect(wa(dialog.root).input.byLabel("Display name").parts.input).toHaveValue("Marvin");

  await dialog.parts.closeButton__button.click();

  await expect(dialog.parts.dialog).toBeHidden();
  await expect(root.getByTestId("events")).toHaveAttribute("data-header-close", "true");
});

test("close uses Escape, preserves events, restores focus and is idempotent", async ({ mount }) => {
  const root = await mount("playwright/dialog/dialog/Default");
  const opener = wa(root).button.byName("Open editor");
  const dialog = wa(root).dialog.byTestId("editor");

  await dialog.close();
  await opener.click();

  await expect(root.getByTestId("events")).toHaveAttribute("data-shown", "true");

  await dialog.close();

  await expect(dialog.parts.dialog).toBeHidden();

  await dialog.close();

  await expect(root.getByTestId("events")).toHaveAttribute("data-hide-source", "dialog");
  await expect(opener.parts.button).toBeFocused();
});

test("headerless dialogs retain accessible-name discovery and Escape dismissal", async ({
  mount,
}) => {
  const root = await mount<typeof stories.Default>("playwright/dialog/dialog/Default", {
    withoutHeader: true,
  });

  await wa(root).button.byName("Open editor").click();

  const dialog = wa(root).dialog.byName("Edit profile", { exact: true });

  await expect(dialog.parts.header).toHaveCount(0);
  await expect(dialog.parts.closeButton).toHaveCount(0);

  await dialog.close();

  await expect(dialog.parts.dialog).toBeHidden();
});

test("slotted labels preserve native matching", async ({ mount }) => {
  const root = await mount<typeof stories.Default>("playwright/dialog/dialog/Default", {
    slotted: true,
  });

  await wa(root).button.byName("Open editor").click();

  const dialog = wa(root).dialog.byName("Edit profile", { exact: true });

  await expect(dialog.parts.dialog).toBeVisible();
  await expect(wa(root).dialog.byLabel("Edit profile").root).toHaveCount(
    await root.getByLabel("Edit profile").count(),
  );

  await dialog.close();

  await expect(dialog.parts.dialog).toBeHidden();
});

test("canceled dismissal is left to the application", async ({ mount }) => {
  const root = await mount<typeof stories.Default>("playwright/dialog/dialog/Default", {
    preventHide: true,
  });

  await wa(root).button.byName("Open editor").click();

  const dialog = wa(root).dialog.byName("Edit profile");

  await dialog.close();

  await expect(root.getByTestId("events")).toHaveAttribute("data-hide-source", "dialog");
  await expect(dialog.parts.dialog).toBeVisible();
  await expect(dialog.root).toHaveJSProperty("open", true);

  await dialog.parts.closeButton__button.click();

  await expect(root.getByTestId("events")).toHaveAttribute("data-header-close", "true");
  await expect(dialog.parts.dialog).toBeVisible();
});

test("footer actions retain declarative application behavior", async ({ mount }) => {
  const root = await mount("playwright/dialog/dialog/Default");

  await wa(root).button.byName("Open editor").click();

  const dialog = wa(root).dialog.byName("Edit profile");

  await wa(dialog.root).button.byName("Save profile").click();

  await expect(dialog.parts.dialog).toBeHidden();
});

test("dialog finders are lazy, strict, scoped and survive host replacement", async ({
  mount,
  page,
}) => {
  const dialog = wa(page).dialog.byTestId("editor");

  await mount("playwright/dialog/dialog/Default");
  await dialog.root.evaluate((el) => el.replaceWith(el.cloneNode(true)));
  await wa(page).button.byName("Open editor").click();
  await dialog.close();

  await expect(dialog.parts.dialog).toBeHidden();

  const root = await mount("playwright/dialog/dialog/Independent");

  await expect(wa(root).dialog.byTestId("editor").close()).rejects.toThrow(/strict mode/);

  const primary = root.getByRole("region", { name: "Primary" });

  await wa(primary).button.byName("Open editor").click();
  await wa(primary).dialog.byName("Edit profile").close();

  await expect(wa(primary).dialog.byTestId("editor").parts.dialog).toBeHidden();
  await expect(
    wa(root.getByRole("region", { name: "Secondary" })).dialog.byTestId("editor").root,
  ).toHaveJSProperty("open", false);
});

test("waits for delayed dialog rendering", async ({ mount }) => {
  const root = await mount("playwright/dialog/dialog/Delayed");
  const dialog = wa(root).dialog.byName("Later");

  await root.getByRole("button", { name: "Show later" }).click();

  await expect(dialog.parts.dialog).toBeVisible();

  await dialog.close();

  await expect(dialog.parts.dialog).toBeHidden();
});

test("supports dialog FrameLocator scopes", async ({ mount, page }) => {
  await mount("playwright/dialog/dialog/InFrame");

  const frame = page.frameLocator('iframe[title="Dialog example"]');

  await frame
    .locator("body")
    .evaluate(async () =>
      window.mount({ story: "playwright/dialog/dialog/Default", props: { lightDismiss: true } }),
    );

  const dialog = wa(frame).dialog.byName("Edit profile");

  for (const via of ["escape", "close-button", "light-dismiss"] as const) {
    await wa(frame).button.byName("Open editor").click();
    await dialog.close({ via });

    await expect(dialog.parts.dialog).toBeHidden();
  }
});
