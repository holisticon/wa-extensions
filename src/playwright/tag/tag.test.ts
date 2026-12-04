import { expect, test } from "../../../test/test.ts";
import { wa } from "../../../exports/playwright.ts";

test("standalone tag removal emits an event without requiring DOM removal", async ({ mount }) => {
  const root = await mount("playwright/tag/tag/Standalone");
  const tag = wa(root).tag.byTestId("standalone-tag");

  await tag.remove();

  await expect(root.getByTestId("tag-event")).toHaveValue("removed");
  await expect(tag.root).toBeVisible();
});
