import { expect, test } from "../../../test/test.ts";
import type * as stories from "./greeting.stories.ts";

test("displays a default greeting", async ({ mount }) => {
  const root = await mount<typeof stories.Default>("greeting/Default");

  expect(root).toContainText("Hello, World!");
});

test("displays a greeting for a given name", async ({ mount }) => {
  const root = await mount<typeof stories.Default>("greeting/Default", { name: "Holisticon" });
  const component = root.locator("wx-greeting");

  expect(component).toHaveAttribute("name", "Holisticon");
  expect(root).toContainText("Hello, Holisticon!");
});
