import { errors } from "@playwright/test";
import { expect, test } from "../../../test/test.ts";
import { wa } from "../../../exports/playwright.ts";
import type * as stories from "./radio-group.story.ts";

test("finds radio groups and exposes documented parts", async ({ mount }) => {
  const root = await mount("playwright/radio-group/radio-group/Default");

  for (const group of [
    wa(root).radioGroup.byName("Delivery", { exact: true }),
    wa(root).radioGroup.byLabel(/delivery/i),
    wa(root).radioGroup.byTestId("delivery"),
    wa(root).radioGroup.byText("Standard", { exact: true }),
    wa(root).radioGroup.byTitle("Shipping speed"),
    wa(root).radioGroup.from(root.locator("wa-radio-group")),
  ]) {
    await expect(group.root).toHaveAttribute("name", "delivery-speed");
  }

  const group = wa(root).radioGroup.byName("Delivery");

  await expect(group.parts.formControl).toHaveAttribute("role", "radiogroup");
  await expect(group.parts.formControlLabel).toHaveText("Delivery");
  await expect(group.parts.formControlInput).toHaveCount(1);
  await expect(group.parts.hint).toHaveText("Choose your delivery speed");
});

test("selects by value and label, preserving exclusivity and events", async ({ mount }) => {
  const root = await mount("playwright/radio-group/radio-group/Default");
  const group = wa(root).radioGroup.byName("Delivery");

  await group.selectOption("express");
  await group.selectOption({ value: "express" });

  await expect(group.root).toHaveJSProperty("value", "express");
  await expect(root.getByTestId("events")).toHaveAttribute("data-changes", "1");
  await expect(root.getByTestId("events")).toHaveAttribute("data-inputs", "1");

  await group.selectOption({ label: "Standard" });

  await expect(group.radios.byName("Standard").root).toBeChecked();
  await expect(group.radios.byName("Express delivery").root).not.toBeChecked();
  await expect(group.root).toHaveJSProperty("value", "standard");
  await expect(root.getByTestId("events")).toHaveAttribute("data-changes", "2");

  await group.radios.byName("Overnight").check();

  await expect(group.root).toHaveJSProperty("value", "overnight");
});

test("slotted group labels preserve native matching", async ({ mount }) => {
  const root = await mount("playwright/radio-group/radio-group/Slotted");
  const group = wa(root).radioGroup.byName("Delivery method");

  await group.selectOption("express");

  await expect(group.root).toHaveJSProperty("value", "express");
  await expect(wa(root).radioGroup.byLabel("Delivery method").root).toHaveCount(
    await root.getByLabel("Delivery method").count(),
  );
});

test("group and radio finders preserve strictness and ownership", async ({ mount }) => {
  const root = await mount("playwright/radio-group/radio-group/Independent");

  await expect(wa(root).radioGroup.byName("Delivery").selectOption("express")).rejects.toThrow(
    /strict mode/,
  );

  const shipping = wa(root.getByRole("region", { name: "Shipping" })).radioGroup.byName("Delivery");
  const billing = wa(root.getByRole("region", { name: "Billing" })).radioGroup.byName("Delivery");

  await shipping.selectOption("express");

  await expect(billing.root).toHaveJSProperty("value", null);
  await expect(billing.radios.from(shipping.radios.byName("Standard").root).root).toHaveCount(0);

  await billing.radios.byName("Standard").check();

  await expect(shipping.root).toHaveJSProperty("value", "express");
  await expect(billing.root).toHaveJSProperty("value", "standard");
});

test("ambiguous radio labels and values fail", async ({ mount }) => {
  const root = await mount("playwright/radio-group/radio-group/Duplicate");
  const group = wa(root).radioGroup.byName("Delivery");

  await expect(group.selectOption("duplicate")).rejects.toThrow(/strict mode/);
  await expect(group.selectOption({ label: "Same" })).rejects.toThrow(/strict mode/);
});

test("radio discovery excludes nested groups", async ({ mount }) => {
  const root = await mount("playwright/radio-group/radio-group/Nested");
  const outer = wa(root).radioGroup.byTestId("outer");
  const inner = wa(root).radioGroup.byTestId("inner");

  await expect(outer.radios.byName("Outer choice", { exact: true }).root).toHaveCount(1);
  await expect(outer.radios.byName("Inner choice", { exact: true }).root).toHaveCount(0);
  await expect(inner.radios.byName("Inner choice", { exact: true }).root).toHaveCount(1);
  await expect(outer.radios.from(inner.radios.byName("Inner choice").root).root).toHaveCount(0);
});

for (const state of ["disabled", "disabledRadio"] as const) {
  test(`selection respects ${state}`, async ({ mount }) => {
    const root = await mount<typeof stories.Default>("playwright/radio-group/radio-group/Default", {
      [state]: true,
    });
    const group = wa(root).radioGroup.byName("Delivery");

    await expect(group.selectOption("express", { timeout: 200 })).rejects.toThrow(
      errors.TimeoutError,
    );

    await expect(group.root).toHaveJSProperty("value", null);

    await expect(group.radios.byName("Express delivery").check({ timeout: 200 })).rejects.toThrow(
      errors.TimeoutError,
    );

    if (state === "disabledRadio") {
      await group.selectOption("standard");

      await expect(group.root).toHaveJSProperty("value", "standard");
    }
  });
}

test("keyboard navigation skips disabled radios and preserves group behavior", async ({
  mount,
}) => {
  const root = await mount<typeof stories.Default>("playwright/radio-group/radio-group/Default", {
    disabledRadio: true,
  });
  const group = wa(root).radioGroup.byName("Delivery");

  await group.selectOption("standard");
  await group.radios.byName("Standard").root.press("ArrowRight");

  await expect(group.root).toHaveJSProperty("value", "overnight");
  await expect(group.radios.byName("Overnight").root).toBeFocused();
});

test("supports button appearance without changing the component API", async ({ mount }) => {
  const root = await mount<typeof stories.Default>("playwright/radio-group/radio-group/Default", {
    appearance: "button",
  });
  const group = wa(root).radioGroup.byName("Delivery");

  await group.selectOption({ label: "Express delivery" });

  await expect(group.radios.byName("Express delivery").root).toBeChecked();
});

test("lazy group and child finders survive host replacement", async ({ mount, page }) => {
  const group = wa(page).radioGroup.byName("Delivery");
  const express = group.radios.byName("Express delivery");
  const root = await mount("playwright/radio-group/radio-group/Default");

  await express.check();
  await root.locator("wa-radio-group").evaluate((el) => el.replaceWith(el.cloneNode(true)));
  await express.check();

  await expect(group.root).toHaveJSProperty("value", "express");
});

test("waits for delayed radios and missing choices use the supplied timeout", async ({ mount }) => {
  const root = await mount("playwright/radio-group/radio-group/Delayed");
  const group = wa(root).radioGroup.byName("Delivery");

  await root.getByRole("button", { name: "Load radios" }).click();
  await group.selectOption("express");

  await expect(group.root).toHaveJSProperty("value", "express");

  await expect(group.selectOption("missing", { timeout: 200 })).rejects.toThrow(
    /Timeout 200ms exceeded/,
  );
});

test("supports radio group FrameLocator scopes", async ({ mount, page }) => {
  await mount("playwright/radio-group/radio-group/InFrame");
  const frame = page.frameLocator('iframe[title="Radio form"]');
  await frame
    .locator("body")
    .evaluate(async () => window.mount({ story: "playwright/radio-group/radio-group/Default" }));
  const group = wa(frame).radioGroup.byName("Delivery");

  await group.selectOption("express");

  await expect(group.root).toHaveJSProperty("value", "express");
});

test("radio discovery targets the host and exposes documented parts", async ({ mount }) => {
  const root = await mount("playwright/radio-group/radio-group/Radio");

  for (const radio of [
    wa(root).radioGroup.byName("Delivery").radios.byName("Express delivery", { exact: true }),
    wa(root).radioGroup.byName("Delivery").radios.byText("Express delivery", { exact: true }),
    wa(root).radioGroup.byName("Delivery").radios.byTestId("express"),
    wa(root).radioGroup.byName("Delivery").radios.byTitle("Delivery speed"),
    wa(root).radioGroup.byName("Delivery").radios.from(root.locator("wa-radio")),
  ]) {
    await expect(radio.root).toHaveAttribute("value", "express");
  }

  const radio = wa(root)
    .radioGroup.byName("Delivery")
    .radios.byName(/express/i);

  await expect(radio.parts.control).toHaveCount(1);
  await expect(radio.parts.label).toHaveCount(1);

  await radio.check();
  await radio.check();

  await expect(radio.root).toBeChecked();
  await expect(radio.parts.checkedIcon).toHaveCount(1);
});

test("radio byLabel follows native aria-label matching", async ({ mount }) => {
  const root = await mount("playwright/radio-group/radio-group/RadioAriaLabel");

  await wa(root).radioGroup.byName("Delivery").radios.byLabel("Express delivery").check();

  await expect(
    wa(root).radioGroup.byName("Delivery").radios.byName("Express delivery").root,
  ).toBeChecked();
});

test("disabled radios cannot be checked", async ({ mount }) => {
  const root = await mount<typeof stories.Radio>("playwright/radio-group/radio-group/Radio", {
    disabled: true,
  });
  const radio = wa(root).radioGroup.byName("Delivery").radios.byName("Express delivery");

  await expect(radio.check({ timeout: 200 })).rejects.toThrow(errors.TimeoutError);

  await expect(radio.root).not.toBeChecked();
});
