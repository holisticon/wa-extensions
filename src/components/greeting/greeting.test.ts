import { expect, test } from "../../../test/test.ts";
import type * as stories from "./greeting.story.ts";

test("displays a default greeting", async ({ mount }) => {
  const root = await mount<typeof stories.Default>("greeting/Default");

  await expect(root).toContainText("Hello, World!");
});

test("displays a greeting for a given name", async ({ mount }) => {
  const root = await mount<typeof stories.Default>("greeting/Default", { name: "Holisticon" });
  const component = root.locator("wx-greeting");

  await expect(component).toHaveAttribute("name", "Holisticon");
  await expect(root).toContainText("Hello, Holisticon!");
});
