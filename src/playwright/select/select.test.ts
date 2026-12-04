import { errors, selectors } from "@playwright/test";
import { expect, test } from "../../../test/test.ts";
import { wa } from "../../../exports/playwright.ts";
import type * as stories from "./select.story.ts";

test("finders preserve Playwright matching and resolve to the host", async ({ mount, page }) => {
  const root = await mount("playwright/select/select/Default");
  const finders = [
    wa(page).select.byName("Country", { exact: true }),
    wa(root).select.byLabel(/country/i),
    wa(root).select.byTestId("country"),
    wa(root).select.byText("Germany", { exact: true }),
    wa(root).select.byPlaceholder("Choose a country", { exact: true }),
    wa(root).select.byTitle("Destination"),
    wa(root).select.from(root.locator("wa-select")),
  ];

  for (const component of finders) {
    await expect(component.root).toHaveAttribute("name", "country-code");
  }
  await expect(wa(root).select.byName("country-code").root).toHaveCount(0);
  await expect(wa(root).select.byName("Count", { exact: true }).root).toHaveCount(0);
  await expect(wa(root).select.byName("Count").root).toHaveCount(1);
});

test("selects by value through real input/change events and clears", async ({ mount, page }) => {
  const root = await mount("playwright/select/select/Default");
  await root.locator("wa-select").evaluate((el) => {
    for (const name of ["input", "change", "wa-clear"]) {
      el.addEventListener(name, () => el.setAttribute(`data-${name}`, "received"));
    }
  });
  const select = wa(page).select.byName("Country");

  expect(await select.selectOption({ value: "de" })).toEqual(["de"]);

  await expect(select.root).toHaveJSProperty("value", "de");
  await expect(select.parts.displayInput).toHaveValue("Germany");
  await expect(select.root).toHaveAttribute("data-input", "received");
  await expect(select.root).toHaveAttribute("data-change", "received");

  await select.clear();
  await select.clear();

  await expect(select.root).toHaveAttribute("data-wa-clear", "received");
  await expect(select.root).toHaveJSProperty("value", null);
});

test("supports slotted labels without matching nested tag names", async ({ mount }) => {
  const root = await mount("playwright/select/select/Slotted");

  // Native getByLabel does not include assigned slot text in this WA/Playwright version.
  await expect(root.getByLabel("Shipping country", { exact: true })).toHaveCount(0);
  await expect(wa(root).select.byLabel("Shipping country", { exact: true }).root).toHaveCount(0);

  const select = wa(root).select.byName("Shipping country", { exact: true });

  await select.selectOption("fr");

  await expect(wa(root).select.byName("Shipping country").root).toHaveJSProperty("value", "fr");
  await expect(wa(root).select.byName("Nested tag").root).toHaveCount(0);
});

test("finders stay lazy across mounting and replacing the host", async ({ mount, page }) => {
  const select = wa(page).select.byName("Country");
  const root = await mount("playwright/select/select/Default");

  await select.selectOption("de");
  await root.locator("wa-select").evaluate((el) => el.replaceWith(el.cloneNode(true)));
  await select.selectOption("fr");

  await expect(select.root).toHaveJSProperty("value", "fr");
});

test("scopes selects independently and retains strictness", async ({ mount }) => {
  const root = await mount("playwright/select/select/Independent");

  await expect(wa(root).select.byName("Country").selectOption("de")).rejects.toThrow(/strict mode/);

  const shipping = wa(root.getByRole("region", { name: "Shipping" })).select.byName("Country");
  const billing = wa(root.getByRole("region", { name: "Billing" })).select.byName("Country");

  await shipping.selectOption("de");
  await billing.selectOption("nl");

  await expect(shipping.root).toHaveJSProperty("value", "de");
  await expect(billing.root).toHaveJSProperty("value", "nl");
});

test("replaces multiple selections and exposes scoped tag and option helpers", async ({
  mount,
}) => {
  const root = await mount("playwright/select/select/Multiple");
  const select = wa(root).select.byName("Countries");
  const germany = select.tags.byText("Germany", { exact: true });

  await expect(germany.root).toHaveText("Germany");
  await expect(germany.parts.content).toHaveAttribute("part", "content");
  await expect(germany.parts.removeButton__button).toBeVisible();
  await expect(select.parts.tag__content).toHaveCount(2);
  await expect(select.parts.tag__removeButton__button).toHaveCount(2);

  await germany.remove();

  await expect(select.root).toHaveJSProperty("value", ["nl"]);
  await expect(germany.root).toHaveCount(0);

  expect((await select.selectOption(["fr", "de"])).sort()).toEqual(["de", "fr"]);

  await select.open();
  const option = select.options.byName("Netherlands", { exact: true });

  await expect(option.root).toHaveText("Netherlands");
  await expect(option.parts.label).toHaveAttribute("part", "label");

  await option.click();

  await expect
    .poll(() =>
      select.root.evaluate((el) => (el as unknown as { value: string[] }).value.slice().sort()),
    )
    .toEqual(["de", "fr", "nl"]);

  await select.close();

  expect(await select.selectOption([])).toEqual([]);

  await expect(select.root).toHaveJSProperty("value", []);
  await expect(select.parts.tag).toHaveCount(0);
});

test("preserves selected options without extra change events", async ({ mount }) => {
  const root = await mount("playwright/select/select/Multiple");
  const select = wa(root).select.byName("Countries");

  await expect(select.root).toHaveJSProperty("value", ["de", "nl"]);

  await select.root.evaluate((el) =>
    el.addEventListener("change", () => el.setAttribute("data-changed", "yes")),
  );

  await select.selectOption(["nl", "de"]);

  await expect(select.root).toHaveJSProperty("value", ["de", "nl"]);
  await expect(select.root).not.toHaveAttribute("data-changed", "yes");
});

test("parts do not accidentally include option parts with the same names", async ({ mount }) => {
  const root = await mount("playwright/select/select/Default");
  const select = wa(root).select.byName("Country");

  await expect(select.parts.start).toHaveCount(1);
  await expect(select.parts.end).toHaveCount(1);
  await expect(select.parts.formControlLabel).toHaveText("Country");
  await expect(select.parts.tag).toHaveCount(0);

  await select.open();
  await select.open();

  await expect(select.parts.listbox).toBeVisible();

  await select.close();
  await select.close();

  await expect(select.parts.listbox).toBeHidden();
});

test("selects delayed options", async ({ mount }) => {
  const root = await mount("playwright/select/select/Delayed");

  await wa(root).select.byName("Country").selectOption("de");

  await expect(root.locator("wa-select")).toHaveJSProperty("value", "de");
});

test("supports nested content, explicit option labels and escaped values", async ({ mount }) => {
  const root = await mount("playwright/select/select/Labels");
  const select = wa(root).select.byName("Country");

  await select.selectOption({ label: "Germany" });

  await expect(select.root).toHaveJSProperty("value", "de");

  await select.selectOption({ label: "The Netherlands" });

  await expect(select.parts.displayInput).toHaveValue("The Netherlands");

  await select.selectOption({ label: "Property label" });

  await expect(select.root).toHaveJSProperty("value", "property");

  await select.selectOption('quote"back\\slash');

  await expect(select.parts.displayInput).toHaveValue("Escaped");

  await expect(select.selectOption({ label: "Duplicate" })).rejects.toThrow(/strict mode/);
});

test("disabled selects and options cannot be selected", async ({ mount }) => {
  let root = await mount<typeof stories.Default>("playwright/select/select/Default", {
    disabled: true,
  });
  let select = wa(root).select.byName("Country");

  await expect(select.selectOption("de", { timeout: 300 })).rejects.toThrow(errors.TimeoutError);

  await expect(select.root).toHaveJSProperty("value", null);

  root = await mount<typeof stories.Default>("playwright/select/select/Default", {
    disabledOption: true,
  });
  select = wa(root).select.byName("Country");

  await expect(select.selectOption("nl", { timeout: 300 })).rejects.toThrow(errors.TimeoutError);

  await expect(select.root).toHaveJSProperty("value", null);
});

test("fails clearly when clearing is unavailable or a single select receives multiple options", async ({
  mount,
}) => {
  const root = await mount<typeof stories.Default>("playwright/select/select/Default", {
    withClear: false,
    value: "de",
  });
  const select = wa(root).select.byName("Country");

  await expect(select.root).toHaveJSProperty("value", "de");

  await expect(select.clear({ timeout: 200 })).rejects.toThrow(/Timeout 200ms exceeded/);
  await expect(select.selectOption(["de", "fr"])).rejects.toThrow(/single wa-select/);

  await expect(select.root).toHaveJSProperty("value", "de");
});

test("forwards explicit timeouts to Playwright operations", async ({ mount }) => {
  const root = await mount("playwright/select/select/Default");

  await expect(
    wa(root).select.byName("Country").selectOption("missing", { timeout: 400 }),
  ).rejects.toThrow(/Timeout 400ms exceeded/);
});

test("uses Playwright's configured action timeout when no timeout is supplied", async ({
  mount,
  page,
}) => {
  await mount("playwright/select/select/Default");
  page.setDefaultTimeout(200);

  await expect(wa(page).select.byTestId("missing").open()).rejects.toThrow(
    /Timeout 200ms exceeded/,
  );
});

test("supports FrameLocator scopes", async ({ mount, page }) => {
  await mount("playwright/select/select/InFrame");
  const frame = page.frameLocator('iframe[title="Form"]');
  await frame.locator("#root").waitFor();
  await frame
    .locator("body")
    .evaluate(async () => window.mount({ story: "playwright/select/select/Default" }));
  const select = wa(frame).select.byName("Country");

  await select.selectOption("de");

  await expect(select.root).toHaveJSProperty("value", "de");
});

test("respects the configured test-ID attribute", async ({ mount }) => {
  const root = await mount("playwright/select/select/Default");
  await root.locator("wa-select").evaluate((el) => {
    el.setAttribute("data-automation", "country");
    el.setAttribute("data-testid", "legacy-country");
    const decoy = el.cloneNode(true) as HTMLElement;
    decoy.setAttribute("data-automation", "decoy");
    decoy.setAttribute("data-testid", "country");
    el.after(decoy);
  });
  selectors.setTestIdAttribute("data-automation");

  try {
    await wa(root).select.byTestId("country").selectOption("de");

    await expect(root.locator('wa-select[data-automation="country"]')).toHaveJSProperty(
      "value",
      "de",
    );
    await expect(root.locator('wa-select[data-automation="decoy"]')).toHaveJSProperty(
      "value",
      null,
    );
  } finally {
    selectors.setTestIdAttribute("data-testid");
  }
});

test("distinguishes an empty option value from an empty selection", async ({ mount }) => {
  const root = await mount("playwright/select/select/EmptyValue");
  const select = wa(root).select.byName("Country");

  expect(await select.selectOption("")).toEqual([""]);

  await expect(select.parts.displayInput).toHaveValue("No country");

  await select.clear();

  await expect(select.root).toHaveJSProperty("value", null);
});

test("scoped option and tag finders cannot escape to another select", async ({ mount }) => {
  const root = await mount("playwright/select/select/Independent");
  const shipping = wa(root.getByRole("region", { name: "Shipping" })).select.byName("Country");
  const billing = wa(root.getByRole("region", { name: "Billing" })).select.byName("Country");

  await shipping.open();

  await expect(billing.options.byName("Germany").root).toHaveCount(0);
  await expect(shipping.options.byName("Germany").root).toHaveCount(1);
  await expect(billing.tags.byText("Germany").root).toHaveCount(0);
});

test("selection tags belong to their select, not sibling selects or unrelated tags", async ({
  mount,
}) => {
  const root = await mount("playwright/select/select/IndependentMultiple");
  const shipping = wa(root.getByRole("region", { name: "Shipping" })).select.byName("Countries");
  const billing = wa(root.getByRole("region", { name: "Billing" })).select.byName("Countries");

  await expect(shipping.tags.byText("Germany", { exact: true }).root).toHaveCount(1);
  await expect(billing.tags.byText("France", { exact: true }).root).toHaveCount(1);
  await expect(shipping.tags.byText("France", { exact: true }).root).toHaveCount(0);
  await expect(billing.tags.byText("Germany", { exact: true }).root).toHaveCount(0);
  await expect(shipping.tags.byText("Unrelated", { exact: true }).root).toHaveCount(0);

  await shipping.tags.byText("Germany", { exact: true }).remove();

  await expect(shipping.root).toHaveJSProperty("value", ["nl"]);
  await expect(billing.root).toHaveJSProperty("value", ["fr"]);
  await expect(billing.tags.byText("France", { exact: true }).root).toBeVisible();
  await expect(wa(root).tag.byTestId("unrelated").root).toBeVisible();
});

test("missing option labels use the supplied timeout without changing the selection", async ({
  mount,
}) => {
  const root = await mount<typeof stories.Default>("playwright/select/select/Default", {
    value: "de",
  });
  const select = wa(root).select.byName("Country");

  await expect(select.selectOption({ label: "Missing" }, { timeout: 200 })).rejects.toThrow(
    /Timeout 200ms/,
  );

  await expect(select.root).toHaveJSProperty("value", "de");
});

test("option discovery excludes nested selects without opening either control", async ({
  mount,
}) => {
  const root = await mount("playwright/select/select/Nested");
  const outer = wa(root).select.byTestId("outer");
  const inner = wa(root).select.byTestId("inner");

  await expect(outer.options.byText("Outer option", { exact: true }).root).toHaveCount(1);
  await expect(outer.options.byText("Inner option", { exact: true }).root).toHaveCount(0);
  await expect(inner.options.byText("Inner option", { exact: true }).root).toHaveCount(1);
  await expect(outer.options.from(inner.options.byText("Inner option").root).root).toHaveCount(0);
  await expect(outer.root).toHaveJSProperty("open", false);
  await expect(inner.root).toHaveJSProperty("open", false);
});
