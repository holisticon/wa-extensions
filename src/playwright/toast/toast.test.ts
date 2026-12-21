import { wa } from "../../../exports/playwright.ts";
import { expect, test } from "../../../test/test.ts";

const story = "playwright/toast/toast/Independent";

test.use({ reducedMotion: "reduce" });

test.beforeEach(async ({ page }) => {
  await page.goto("/");
  await page.evaluate((id) => window.mount({ story: id }), story);
});

test("finds notifications by exact or regex message within the owning stack", async ({ page }) => {
  const primary = page.getByRole("region", { name: "Primary" });
  const secondary = page.getByRole("region", { name: "Secondary" });
  const toast = wa(primary).toast.byTestId("notifications");
  const otherToast = wa(secondary).toast.byTestId("notifications");

  await primary.getByRole("button", { name: "Show messages" }).click();
  await secondary.getByRole("button", { name: "Show messages" }).click();

  await expect(toast.parts.stack).toBeVisible();
  await expect(toast.items.byText("Saved", { exact: true }).root).toHaveText("Saved");
  await expect(toast.items.byText(/^Saved as draft$/).parts.content).toBeVisible();
  const otherSaved = otherToast.items.byText("Saved", { exact: true });
  await expect(otherSaved.root).toBeVisible();
  await expect(toast.items.from(otherSaved.root).root).toHaveCount(0);
});

test("keeps toast and item locators lazy through stack replacement", async ({ page }) => {
  const primary = page.getByRole("region", { name: "Primary" });
  const toast = wa(page).toast.from(primary.getByTestId("notifications"));
  const saved = toast.items.byText("Saved", { exact: true });

  await expect(saved.root).toHaveCount(0);

  await primary.getByRole("button", { name: "Show messages" }).click();

  await expect(saved.root).toBeVisible();

  await primary.getByRole("button", { name: "Replace stack" }).click();

  await expect(saved.root).toHaveCount(0);

  await primary.getByRole("button", { name: "Show messages" }).click();

  await expect(saved.root).toBeVisible();
});

test("dismisses one notification through the native close button", async ({ page }) => {
  const primary = page.getByRole("region", { name: "Primary" });
  const toast = wa(primary).toast.byTestId("notifications");
  const saved = toast.items.byText("Saved", { exact: true });

  await primary.getByRole("button", { name: "Show messages" }).click();

  await saved.dismiss({ timeout: 5000 });

  await expect(saved.root).toHaveCount(0);
  await expect(toast.items.byText(/^Saved as draft$/).root).toBeVisible();
  await expect(primary.getByTestId("dismissed")).toHaveValue("Saved;");
});

test("dismissAll handles duplicates without targeting sibling stacks", async ({ page }) => {
  const primary = page.getByRole("region", { name: "Primary" });
  const secondary = page.getByRole("region", { name: "Secondary" });
  const toast = wa(primary).toast.byTestId("notifications");
  const saved = toast.items.byText("Saved", { exact: true });

  await primary.getByRole("button", { name: "Show duplicates" }).click();
  await secondary.getByRole("button", { name: "Show messages" }).click();

  await expect(saved.dismiss()).rejects.toThrow(/strict mode/);
  await expect(wa(page).toast.byTestId("notifications").dismissAll()).rejects.toThrow(
    /strict mode/,
  );

  await toast.dismissAll();

  await expect(saved.root).toHaveCount(0);
  await expect(primary.getByTestId("dismissed")).toHaveValue("Saved;Saved;");
  await expect(
    wa(secondary).toast.byTestId("notifications").items.byText("Saved", { exact: true }).root,
  ).toBeVisible();
  await expect(secondary.getByTestId("dismissed")).toHaveValue("");
});

test("dismissAll respects canceled dismissals and leaves new notifications alone", async ({
  page,
}) => {
  const primary = page.getByRole("region", { name: "Primary" });
  const toast = wa(primary).toast.byTestId("notifications");

  await primary.getByRole("button", { name: "Show special messages" }).click();

  await toast.dismissAll();

  await expect(primary.getByTestId("dismissed")).toHaveValue("Show another;");
  await expect(toast.items.byText("Keep this", { exact: true }).root).toBeVisible();
  await expect(toast.items.byText("New notification", { exact: true }).root).toBeVisible();
});

test("dismissAll does nothing on an empty stack", async ({ page }) => {
  const primary = page.getByRole("region", { name: "Primary" });
  const toast = wa(primary).toast.byTestId("notifications");

  await toast.dismissAll();

  await expect(primary.getByTestId("dismissed")).toHaveValue("");
});

test("supports FrameLocator scopes", async ({ page }) => {
  await page.evaluate(() => window.mount({ story: "playwright/toast/toast/InFrame" }));
  const frame = page.frameLocator('iframe[title="Toast example"]');
  const primary = frame.getByRole("region", { name: "Primary" });
  const body = frame.locator("body");
  await expect.poll(() => body.evaluate(() => typeof window.mount)).toBe("function");
  await body.evaluate((_, id) => window.mount({ story: id }), story);
  const toast = wa(frame).toast.from(primary.getByTestId("notifications"));

  await primary.getByRole("button", { name: "Show messages" }).click();

  await expect(toast.items.byText("Saved", { exact: true }).root).toBeVisible();

  await toast.dismissAll();

  await expect(primary.getByTestId("dismissed")).toHaveValue("Saved as draft;Saved;");
});
