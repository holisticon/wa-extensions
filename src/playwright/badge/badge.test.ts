import { wa } from "../../../exports/playwright.ts";
import { expect, test } from "../../../test/test.ts";

test("discovers badge hosts with native matching and documented parts", async ({ mount }) => {
  const root = await mount("playwright/badge/badge/Default");

  for (const badge of [
    wa(root).badge.byTestId("new"),
    wa(root).badge.byTitle("Notification status", { exact: true }),
    wa(root).badge.byText("New", { exact: true }),
    wa(root).badge.from(root.locator("wa-badge")),
  ]) {
    await expect(badge.root).toHaveJSProperty("tagName", "WA-BADGE");
  }

  const badge = wa(root).badge.byTestId("new");

  await expect(badge.parts.badge).toHaveRole("status");
  await expect(badge.root).toContainText("New");
  await expect(badge.parts.start).toHaveCount(1);
  await expect(badge.parts.end).toHaveCount(1);
});

test("finds badges inside Web Awesome buttons", async ({ mount }) => {
  const root = await mount("playwright/badge/badge/WithButton");
  const button = wa(root).button.byName("Requests");
  const badge = wa(button.root).badge.byText("30", { exact: true });

  await expect(badge.root).toHaveText("30");
  await expect(badge.parts.badge).toHaveRole("status");
});
