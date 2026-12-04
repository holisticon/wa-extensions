import { errors } from "@playwright/test";
import { expect, test } from "../../../test/test.ts";
import { wa } from "../../../exports/playwright.ts";
import type * as stories from "./input.story.ts";

test("discovers inputs and exposes documented parts", async ({ mount }) => {
  const root = await mount("playwright/input/input/Default");

  for (const input of [
    wa(root).input.byName("Email", { exact: true }),
    wa(root).input.byLabel(/email/i),
    wa(root).input.byPlaceholder("you@example.com"),
    wa(root).input.byTestId("email"),
    wa(root).input.byTitle("Contact email"),
    wa(root).input.byText("Email", { exact: true }),
    wa(root).input.from(root.locator("wa-input")),
  ]) {
    await expect(input.root).toHaveAttribute("name", "email-address");
  }

  const input = wa(root).input.byName("Email");

  await expect(input.parts.input).toHaveAttribute("type", "email");
  await expect(input.parts.inputWrapper).toHaveCount(1);
  await expect(input.parts.formControlLabel).toHaveText("Email");
  await expect(input.parts.start).toHaveCount(1);
  await expect(input.parts.end).toHaveCount(1);
  await expect(input.parts.hint).toHaveCount(1);
  await expect(input.parts.clearButton).toHaveCount(0);
});

test("fills and clears without committing or activating the clear button", async ({ mount }) => {
  const root = await mount<typeof stories.Default>("playwright/input/input/Default", {
    withClear: false,
  });
  const input = wa(root).input.byName("Email");

  await input.fill("person@example.com");

  await expect(input.root).toHaveJSProperty("value", "person@example.com");
  await expect(input.parts.input).toBeFocused();
  await expect(root.getByTestId("events")).toHaveAttribute("data-input", "1");
  await expect(root.getByTestId("events")).not.toHaveAttribute("data-change");

  await input.clear();

  await expect(input.parts.input).toHaveValue("");
  await expect(root.getByTestId("events")).not.toHaveAttribute("data-wa-clear");
  await expect(root.getByTestId("events")).not.toHaveAttribute("data-change");

  await input.fill("committed@example.com");
  await root.getByRole("button", { name: "Outside" }).click();

  await expect(root.getByTestId("events")).toHaveAttribute("data-change", "1");
});

test("the clear-button part retains Web Awesome's distinct events", async ({ mount }) => {
  const root = await mount("playwright/input/input/Default");
  const input = wa(root).input.byName("Email");

  await input.fill("person@example.com");
  await input.parts.input.blur();
  await input.parts.clearButton.click();

  await expect(input.root).toHaveJSProperty("value", "");
  await expect(root.getByTestId("events")).toHaveAttribute("data-wa-clear", "1");
  await expect(root.getByTestId("events")).toHaveAttribute("data-change", "2");
});

for (const [type, role, value] of [
  ["date", "textbox", "2026-11-27"],
  ["datetime-local", "textbox", "2026-11-27T12:30"],
  ["email", "textbox", "person@example.com"],
  ["number", "spinbutton", "42"],
  ["password", "textbox", "secret"],
  ["search", "searchbox", "example"],
  ["tel", "textbox", "+49123456789"],
  ["text", "textbox", "example"],
  ["time", "textbox", "12:30"],
  ["url", "textbox", "https://example.com"],
] as const) {
  test(`preserves native discovery for ${type} inputs`, async ({ mount }) => {
    const root = await mount<typeof stories.Default>("playwright/input/input/Default", { type });
    await expect(root.getByRole(role, { name: "Email" })).toHaveCount(1);
    await expect(wa(root).input.byName("Email").root).toHaveCount(1);

    const input = wa(root).input.byLabel("Email");

    await input.fill(value);

    await expect(input.parts.input).toHaveValue(value);
    await expect(input.root).toHaveJSProperty("value", value);
  });
}

for (const state of ["disabled", "readonly"] as const) {
  test(`editing respects ${state}`, async ({ mount }) => {
    const root = await mount<typeof stories.Default>("playwright/input/input/Default", {
      [state]: true,
    });
    const input = wa(root).input.byLabel("Email");

    await expect(input.fill("blocked", { timeout: 200 })).rejects.toThrow(errors.TimeoutError);
    await expect(input.clear({ timeout: 200 })).rejects.toThrow(errors.TimeoutError);

    await expect(input.parts.input).toHaveValue("");
  });
}

test("slotted labels match native queries and ignore nested actions", async ({ mount }) => {
  const root = await mount("playwright/input/input/Slotted");
  const input = wa(root).input.byName("Contact email");

  await input.fill("slotted@example.com");

  await expect(input.parts.input).toHaveValue("slotted@example.com");
  await expect(wa(root).input.byLabel("Contact email").root).toHaveCount(
    await root.getByLabel("Contact email").count(),
  );
  await expect(wa(root).input.byName("Nested action").root).toHaveCount(0);
});

test("input finders are lazy, strict and scoped across host replacement", async ({
  mount,
  page,
}) => {
  const input = wa(page).input.byLabel("Email");
  const root = await mount("playwright/input/input/Default");

  await input.fill("before@example.com");
  await root.locator("wa-input").evaluate((el) => el.replaceWith(el.cloneNode(true)));
  await input.fill("after@example.com");

  await expect(input.parts.input).toHaveValue("after@example.com");

  const independent = await mount("playwright/input/input/Independent");

  await expect(wa(independent).input.byLabel("Email").fill("ambiguous")).rejects.toThrow(
    /strict mode/,
  );

  const work = wa(independent.getByRole("region", { name: "Work" })).input.byLabel("Email");

  await work.fill("work@example.com");

  await expect(
    wa(independent.getByRole("region", { name: "Home" })).input.byLabel("Email").parts.input,
  ).toHaveValue("");
});

test("supports input FrameLocator scopes", async ({ mount, page }) => {
  await mount("playwright/input/input/InFrame");
  const frame = page.frameLocator('iframe[title="Input form"]');
  await frame
    .locator("body")
    .evaluate(async () => window.mount({ story: "playwright/input/input/Default" }));
  const input = wa(frame).input.byLabel("Email");

  await input.fill("frame@example.com");

  await expect(input.root).toHaveJSProperty("value", "frame@example.com");
});
