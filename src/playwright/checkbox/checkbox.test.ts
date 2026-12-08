import { errors } from "@playwright/test";
import { expect, test } from "../../../test/test.ts";
import { wa } from "../../../exports/playwright.ts";
import type * as stories from "./checkbox.story.ts";

test("discovers checkbox hosts and exposes their documented parts", async ({ mount }) => {
  const root = await mount("playwright/checkbox/checkbox/Default");

  for (const checkbox of [
    wa(root).checkbox.byName("Accept terms", { exact: true }),
    wa(root).checkbox.byText("terms", { exact: true }),
    wa(root).checkbox.byTestId("consent"),
    wa(root).checkbox.byTitle("Consent"),
    wa(root).checkbox.from(root.locator("wa-checkbox")),
  ]) {
    await expect(checkbox.root).toHaveAttribute("name", "accepted");
  }
  await expect(wa(root).checkbox.byLabel("Accept terms").root).toHaveCount(
    await root.getByLabel("Accept terms").count(),
  );

  const checkbox = wa(root).checkbox.byName("Accept terms");

  await expect(checkbox.parts.checkbox).toHaveCount(1);
  await expect(checkbox.parts.control).toHaveCount(1);
  await expect(checkbox.parts.label).toHaveCount(1);
  await expect(checkbox.parts.hint).toHaveText("Required for registration");
});

test("check, uncheck and setChecked retain native idempotency and events", async ({ mount }) => {
  const root = await mount("playwright/checkbox/checkbox/Default");
  const checkbox = wa(root).checkbox.byName("Accept terms");

  await checkbox.check();
  await checkbox.check();

  await expect(checkbox.root).toHaveJSProperty("checked", true);
  await expect(checkbox.parts.checkedIcon).toHaveCount(1);
  await expect(root.getByTestId("events")).toHaveAttribute("data-changes", "1");

  await checkbox.uncheck();
  await checkbox.uncheck();

  await expect(checkbox.root).toHaveJSProperty("checked", false);
  await expect(root.getByTestId("events")).toHaveAttribute("data-changes", "2");

  await checkbox.setChecked(true);
  await checkbox.setChecked(true);

  await expect(checkbox.root).toHaveJSProperty("checked", true);
  await expect(root.getByTestId("events")).toHaveAttribute("data-changes", "3");

  await checkbox.setChecked(false);
  await checkbox.setChecked(false);

  await expect(checkbox.root).toHaveJSProperty("checked", false);
  await expect(root.getByTestId("events")).toHaveAttribute("data-changes", "4");
});

test("uncheck leaves an already-unchecked indeterminate checkbox unchanged", async ({ mount }) => {
  const root = await mount<typeof stories.Default>("playwright/checkbox/checkbox/Default", {
    indeterminate: true,
  });
  const checkbox = wa(root).checkbox.byName("Accept terms");

  await expect(checkbox.parts.indeterminateIcon).toHaveCount(1);

  await checkbox.uncheck();

  await expect(checkbox.root).toHaveJSProperty("checked", false);
  await expect(checkbox.root).toHaveJSProperty("indeterminate", true);
  await expect(root.getByTestId("events")).not.toHaveAttribute("data-changes");

  await checkbox.check();

  await expect(checkbox.root).toHaveJSProperty("checked", true);
  await expect(checkbox.root).toHaveJSProperty("indeterminate", false);
});

test("check leaves an already-checked indeterminate checkbox unchanged", async ({ mount }) => {
  const root = await mount<typeof stories.Default>("playwright/checkbox/checkbox/Default", {
    checked: true,
    indeterminate: true,
  });
  const checkbox = wa(root).checkbox.byName("Accept terms");

  await checkbox.check();

  await expect(checkbox.root).toHaveJSProperty("indeterminate", true);

  await checkbox.uncheck();

  await expect(checkbox.root).toHaveJSProperty("indeterminate", false);
  await expect(checkbox.root).toHaveJSProperty("checked", false);
});

test("disabled checkboxes reject state changes", async ({ mount }) => {
  const root = await mount<typeof stories.Default>("playwright/checkbox/checkbox/Default", {
    disabled: true,
  });
  const checkbox = wa(root).checkbox.byName("Accept terms");

  await expect(checkbox.check({ timeout: 200 })).rejects.toThrow(errors.TimeoutError);

  await expect(checkbox.root).toHaveJSProperty("checked", false);
});

test("checkbox discovery is strict, scoped and survives replacement", async ({ mount, page }) => {
  const checkbox = wa(page).checkbox.byName("Accept terms");
  const root = await mount("playwright/checkbox/checkbox/Default");

  await checkbox.check();
  await root.locator("wa-checkbox").evaluate((el) => el.replaceWith(el.cloneNode(true)));
  await checkbox.check();

  await expect(checkbox.root).toHaveJSProperty("checked", true);

  const independent = await mount("playwright/checkbox/checkbox/Independent");

  await expect(wa(independent).checkbox.byName("Accept terms").check()).rejects.toThrow(
    /strict mode/,
  );

  await wa(independent.getByRole("region", { name: "First" }))
    .checkbox.byName("Accept terms")
    .check();

  await expect(
    wa(independent.getByRole("region", { name: "Second" })).checkbox.byName("Accept terms").root,
  ).toHaveJSProperty("checked", false);
});
