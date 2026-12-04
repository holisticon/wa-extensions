import { errors, selectors } from "@playwright/test";
import { wa } from "../../../exports/playwright.ts";
import { expect, test } from "../../../test/test.ts";
import type * as stories from "./button.story.ts";

test("discovers button hosts with native matching and documented parts", async ({ mount }) => {
  const root = await mount("playwright/button/button/Default");

  for (const button of [
    wa(root).button.byName(/Save/),
    wa(root).button.byText("Save", { exact: true }),
    wa(root).button.byTestId("save"),
    wa(root).button.byTitle("Save changes"),
    wa(root).button.from(root.locator("wa-button")),
  ]) {
    await expect(button.root).toHaveAttribute("name", "save-action");
  }

  const button = wa(root).button.byTestId("save");

  await expect(button.parts.button).toHaveRole("button");

  for (const name of ["label", "start", "end", "caret"] as const) {
    await expect(button.parts[name]).toHaveCount(1);
  }

  await expect(button.parts.spinner).toHaveCount(0);
  await expect(wa(root).button.byName("save-action").root).toHaveCount(0);
  await expect(wa(root).button.byName("Sav", { exact: true }).root).toHaveCount(0);
});

test("click forwards native options and emits real click events", async ({ mount }) => {
  const root = await mount("playwright/button/button/Default");

  await wa(root)
    .button.byTestId("save")
    .click({ modifiers: ["Shift"] });

  await expect(root.getByTestId("events")).toHaveAttribute("data-clicks", "1");
  await expect(root.getByTestId("events")).toHaveAttribute("data-shift", "true");
});

test("finds links by their accessible name and preserves navigation", async ({ mount, page }) => {
  const root = await mount<typeof stories.Default>("playwright/button/button/Default", {
    href: "#saved",
  });
  const name = await root.getByRole("link").getAttribute("href");

  expect(name).toBe("#saved");

  const button = wa(root).button.byName(/Save/);

  await expect(button.parts.button).toHaveRole("link");

  await button.click();

  await expect(page).toHaveURL(/#saved$/);
});

test("icon-only buttons use their native accessible name", async ({ mount }) => {
  const root = await mount("playwright/button/button/Icon");

  await expect(root.getByRole("button", { name: "Settings", exact: true })).toHaveCount(1);

  const button = wa(root).button.byName("Settings", { exact: true });

  await expect(button.root).toHaveAttribute("data-testid", "settings");

  await button.click();

  await expect(root.locator("output")).toHaveText("Settings opened");
});

for (const href of [undefined, "#disabled"]) {
  test(`disabled ${href ? "links" : "buttons"} retain native actionability`, async ({ mount }) => {
    const root = await mount<typeof stories.Default>("playwright/button/button/Default", {
      disabled: true,
      ...(href ? { href } : {}),
    });
    const button = wa(root).button.byTestId("save");

    await expect(button.parts.button).toBeDisabled();
    await expect(button.click({ timeout: 200 })).rejects.toThrow(errors.TimeoutError);
    await expect(root.getByTestId("events")).not.toHaveAttribute("data-clicks");
  });
}

test("loading follows Web Awesome behavior without inventing an additional disabled state", async ({
  mount,
}) => {
  const root = await mount<typeof stories.Default>("playwright/button/button/Default", {
    loading: true,
  });
  const button = wa(root).button.byTestId("save");

  await expect(button.parts.spinner).toHaveCount(1);

  await button.click();

  await expect(root.getByTestId("events")).not.toHaveAttribute("data-clicks");
});

test("submit buttons preserve form submission and the submitter value", async ({ mount }) => {
  const root = await mount("playwright/button/button/Form");

  await wa(root).button.byName("Save", { exact: true }).click();

  await expect(root.locator("form")).toHaveAttribute("data-submitted", "save");
});

test("button discovery is lazy, strict, and scoped across host replacement", async ({
  mount,
  page,
}) => {
  const button = wa(page).button.byTestId("save");
  const root = await mount("playwright/button/button/Default");

  await button.click();
  await button.root.evaluate((el) => el.replaceWith(el.cloneNode(true)));
  await button.click();

  await expect(root.getByTestId("events")).toHaveAttribute("data-clicks", "2");

  const independent = await mount("playwright/button/button/Independent");

  await expect(wa(independent).button.byName(/Save/).click()).rejects.toThrow(/strict mode/);

  await wa(independent.getByRole("region", { name: "Primary" }))
    .button.byName(/Save/)
    .click();

  await expect(
    independent.getByRole("region", { name: "Secondary" }).getByTestId("events"),
  ).not.toHaveAttribute("data-clicks");
});

test("waits for delayed button rendering", async ({ mount }) => {
  const root = await mount("playwright/button/button/Delayed");
  const button = wa(root).button.byName("Later");

  await root.getByRole("button", { name: "Render button" }).click();
  await button.click();

  await expect(root.locator("output")).toHaveText("Delayed action completed");
});

test("supports FrameLocator scopes and configured test IDs", async ({ mount, page }) => {
  await mount("playwright/button/button/InFrame");

  const frame = page.frameLocator('iframe[title="Button example"]');

  await frame
    .locator("body")
    .evaluate(async () => window.mount({ story: "playwright/button/button/Default" }));
  await frame.getByTestId("save").evaluate((el) => {
    el.setAttribute("data-automation", "save");
    el.setAttribute("data-testid", "legacy-save");
    const decoy = el.cloneNode(true) as HTMLElement;
    decoy.setAttribute("data-automation", "decoy");
    decoy.setAttribute("data-testid", "save");
    el.after(decoy);
  });
  selectors.setTestIdAttribute("data-automation");
  try {
    const button = wa(frame).button.byTestId("save");

    await expect(button.root).toHaveAttribute("data-automation", "save");

    await button.click();
  } finally {
    selectors.setTestIdAttribute("data-testid");
  }

  await expect(frame.getByTestId("events")).toHaveAttribute("data-clicks", "1");
});
