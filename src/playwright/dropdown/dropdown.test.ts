import { wa } from "../../../exports/playwright.ts";
import { expect, test } from "../../../test/test.ts";
import type * as stories from "./dropdown.story.ts";

for (const nativeTrigger of [false, true]) {
  test(`selectItem opens and selects with a ${nativeTrigger ? "native" : "WA"} trigger`, async ({
    mount,
  }) => {
    const root = await mount<typeof stories.Default>("playwright/dropdown/dropdown/Default", {
      nativeTrigger,
    });
    const dropdown = wa(root).dropdown.byTestId("actions");

    await dropdown.selectItem("Edit");

    await expect(root.getByTestId("events")).toHaveAttribute("data-selected", "edit");
    await expect(dropdown.parts.menu).toBeHidden();

    await dropdown.selectItem(/^edit$/i);

    await expect(root.getByTestId("events")).toHaveAttribute("data-selections", "2");
    await expect(dropdown.parts.menu).toBeHidden();
  });
}

test("selectItem leaves an already-open menu open until native item selection", async ({
  mount,
}) => {
  const root = await mount<typeof stories.Default>("playwright/dropdown/dropdown/Default", {
    keepOpen: true,
  });
  const dropdown = wa(root).dropdown.byTestId("actions");

  await dropdown.open();
  await dropdown.selectItem("Edit");

  await expect(root.getByTestId("events")).toHaveAttribute("data-selected", "edit");
  await expect(dropdown.parts.menu).toBeVisible();
});

test("selectItem forwards native timeouts for disabled triggers and items", async ({ mount }) => {
  let root = await mount<typeof stories.Default>("playwright/dropdown/dropdown/Default", {
    disabled: true,
  });

  await expect(wa(root).dropdown.byTestId("actions").open({ timeout: 100 })).rejects.toThrow(
    /Timeout 100ms exceeded/,
  );
  await expect(
    wa(root).dropdown.byTestId("actions").selectItem("Edit", { timeout: 100 }),
  ).rejects.toThrow(/Timeout/);
  await expect(root.getByTestId("events")).not.toHaveAttribute("data-selected");

  root = await mount("playwright/dropdown/dropdown/Default");

  await expect(
    wa(root).dropdown.byTestId("actions").selectItem("Blocked", { timeout: 100 }),
  ).rejects.toThrow(/Timeout/);
  await expect(root.getByTestId("events")).not.toHaveAttribute("data-selected");

  await expect(
    wa(root).dropdown.byTestId("actions").items.byName("Blocked").click({ timeout: 100 }),
  ).rejects.toThrow(/Timeout 100ms exceeded/);
});

test("selectItem preserves strict matching and parent ownership", async ({ mount }) => {
  const root = await mount("playwright/dropdown/dropdown/Independent");
  const primary = wa(root.getByRole("region", { name: "Primary" })).dropdown.byTestId("actions");
  const secondary = wa(root.getByRole("region", { name: "Secondary" })).dropdown.byTestId(
    "actions",
  );

  await expect(primary.selectItem("PDF", { timeout: 100 })).rejects.toThrow(/Timeout/);
  await expect(primary.selectItem("Edi", { timeout: 100 })).rejects.toThrow(/Timeout/);

  await expect(
    root.getByRole("region", { name: "Primary" }).getByTestId("events"),
  ).not.toHaveAttribute("data-selected");
  await expect(secondary.parts.menu).toBeHidden();

  await primary.selectItem("Edit");

  await expect(root.getByRole("region", { name: "Primary" }).getByTestId("events")).toHaveAttribute(
    "data-selected",
    "edit",
  );
  await expect(
    root.getByRole("region", { name: "Secondary" }).getByTestId("events"),
  ).not.toHaveAttribute("data-selected");

  await primary.items.byTestId("edit").root.evaluate((el) => el.after(el.cloneNode(true)));

  await expect(primary.selectItem("Edit")).rejects.toThrow(/strict mode/);
});

test("discovers dropdown hosts and child finders do not open menus", async ({ mount }) => {
  const root = await mount("playwright/dropdown/dropdown/Default");

  for (const dropdown of [
    wa(root).dropdown.byTestId("actions"),
    wa(root).dropdown.byTitle("File actions"),
    wa(root).dropdown.byText("Edit", { exact: true }),
    wa(root).dropdown.from(root.locator("wa-dropdown")),
  ]) {
    await expect(dropdown.root).toHaveAttribute("data-testid", "actions");
  }

  const dropdown = wa(root).dropdown.byTestId("actions");
  const edit = dropdown.items.byName("Edit", { exact: true, includeHidden: true });

  await expect(edit.root).toHaveCount(1);
  await expect(dropdown.root).toHaveJSProperty("open", false);
  await expect(dropdown.parts.menu).toBeHidden();
  await expect(dropdown.trigger).toHaveText("Options");
});

for (const nativeTrigger of [false, true]) {
  test(`open and close are idempotent with ${nativeTrigger ? "native" : "WA"} triggers`, async ({
    mount,
  }) => {
    const root = await mount<typeof stories.Default>("playwright/dropdown/dropdown/Default", {
      nativeTrigger,
    });
    const dropdown = wa(root).dropdown.byTestId("actions");

    await dropdown.open();
    await dropdown.open();

    await expect(dropdown.parts.menu).toBeVisible();

    await dropdown.close();
    await dropdown.close();

    await expect(dropdown.parts.menu).toBeHidden();
  });
}

test("item matching and clicking preserve native roles, parts, events and dismissal", async ({
  mount,
}) => {
  const root = await mount("playwright/dropdown/dropdown/Default");
  const dropdown = wa(root).dropdown.byTestId("actions");

  await dropdown.open();

  for (const item of [
    dropdown.items.byName(/edit/i),
    dropdown.items.byText("Edit", { exact: true }),
    dropdown.items.byTestId("edit"),
    dropdown.items.byTitle("Edit document"),
  ]) {
    await expect(item.root).toHaveAttribute("value", "edit");
  }

  const edit = dropdown.items.byName("Edit", { exact: true });

  for (const name of ["label", "icon", "details"] as const) {
    await expect(edit.parts[name]).toHaveCount(1);
  }

  await expect(dropdown.items.byName("Edi", { exact: true }).root).toHaveCount(0);

  await edit.click();

  await expect(root.getByTestId("events")).toHaveAttribute("data-selected", "edit");
  await expect(dropdown.parts.menu).toBeHidden();
});

test("checkbox items delegate to native checked-state actions", async ({ mount }) => {
  const root = await mount<typeof stories.Default>("playwright/dropdown/dropdown/Default", {
    keepOpen: true,
  });
  const dropdown = wa(root).dropdown.byTestId("actions");

  await dropdown.open();

  const grid = dropdown.items.byName("Show grid", { exact: true });

  await expect(grid.root).toHaveRole("menuitemcheckbox");

  await grid.check();
  await grid.check();

  await expect(grid.root).toBeChecked();
  await expect(grid.parts.checkmark).toHaveCount(1);
  await expect(root.getByTestId("events")).toHaveAttribute("data-selections", "1");

  await grid.uncheck();
  await grid.uncheck();
  await grid.setChecked(true);
  await grid.setChecked(true);

  await expect(grid.root).toBeChecked();
  await expect(root.getByTestId("events")).toHaveAttribute("data-selections", "3");

  await grid.setChecked(false);
  await grid.setChecked(false);

  await expect(grid.root).not.toBeChecked();
  await expect(root.getByTestId("events")).toHaveAttribute("data-selections", "4");
  await expect(dropdown.parts.menu).toBeVisible();
});

for (const [direction, story] of [
  ["LTR", "Default"],
  ["component RTL", "RightToLeft"],
  ["inherited CSS RTL", "InheritedDirection"],
  ["document RTL", "Default"],
] as const) {
  test(`submenu cycles respect ownership and direction in ${direction}`, async ({
    mount,
    page,
  }) => {
    const root = await mount(`playwright/dropdown/dropdown/${story}`);

    if (direction === "document RTL") {
      await page.evaluate(() => {
        document.documentElement.dir = "rtl";
      });
    }

    const dropdown = wa(root).dropdown.byTestId("actions");

    await dropdown.open();

    const exportItem = dropdown.items.byTestId("export");
    const pdf = exportItem.items.byTestId("pdf");

    await expect(dropdown.items.byTestId("pdf").root).toHaveCount(0);
    await expect(pdf.root).toBeHidden();

    for (let cycle = 0; cycle < 3; cycle++) {
      await exportItem.openSubmenu();
      await exportItem.openSubmenu();

      await expect(pdf.root).toBeVisible();
      await expect(exportItem.parts.label).toHaveCount(1);
      await expect(exportItem.parts.submenuIcon).toHaveCount(1);

      await exportItem.closeSubmenu();
      await exportItem.closeSubmenu();

      await expect(pdf.root).toBeHidden();
      await expect(dropdown.parts.menu).toBeVisible();
    }

    await exportItem.openSubmenu();
    await pdf.click();

    await expect(root.getByTestId("events")).toHaveAttribute("data-selected", "pdf");

    if (direction === "document RTL") {
      await page.evaluate(() => {
        document.documentElement.dir = "";
      });
    }
  });
}

test("link items retain menuitem semantics and navigate", async ({ mount, page }) => {
  const root = await mount("playwright/dropdown/dropdown/Default");
  const dropdown = wa(root).dropdown.byTestId("actions");

  await dropdown.open();

  const visit = dropdown.items.byName("Visit", { exact: true });

  await expect(visit.root).toHaveRole("menuitem");

  await visit.click();

  await expect(page).toHaveURL(/#destination$/);
});

test("a canceled hide remains owned by the application", async ({ mount }) => {
  const root = await mount<typeof stories.Default>("playwright/dropdown/dropdown/Default", {
    preventHide: true,
  });
  const dropdown = wa(root).dropdown.byTestId("actions");

  await dropdown.open();
  await dropdown.close();

  await expect(dropdown.root).toHaveAttribute("data-hide-requested", "true");
  await expect(dropdown.root).toHaveJSProperty("open", true);
  await expect(dropdown.parts.menu).toBeVisible();
});

test("dropdowns stay lazy and strict after replacement and across sibling scopes", async ({
  mount,
  page,
}) => {
  const dropdown = wa(page).dropdown.byTestId("actions");

  await mount("playwright/dropdown/dropdown/Default");
  await dropdown.open();
  await dropdown.close();

  await expect(dropdown.parts.menu).toBeHidden();

  await dropdown.root.evaluate((el) => el.replaceWith(el.cloneNode(true)));
  await dropdown.open();

  await expect(dropdown.parts.menu).toBeVisible();

  const root = await mount("playwright/dropdown/dropdown/Independent");

  await expect(wa(root).dropdown.byTestId("actions").open()).rejects.toThrow(/strict mode/);

  const primary = wa(root.getByRole("region", { name: "Primary" })).dropdown.byTestId("actions");
  const secondary = wa(root.getByRole("region", { name: "Secondary" })).dropdown.byTestId(
    "actions",
  );

  await primary.open();

  await expect(secondary.parts.menu).toBeHidden();
  await expect(primary.items.from(secondary.items.byTestId("edit").root).root).toHaveCount(0);
});

test("item helpers wait for delayed rendering", async ({ mount }) => {
  const root = await mount("playwright/dropdown/dropdown/Delayed");
  const dropdown = wa(root).dropdown.byTestId("actions");
  await dropdown.selectItem("Later");

  await expect(dropdown.root).toHaveAttribute("data-selected", "later");
  await expect(dropdown.parts.menu).toBeHidden();
});

test("supports dropdown FrameLocator scopes", async ({ mount, page }) => {
  await mount("playwright/dropdown/dropdown/InFrame");

  const frame = page.frameLocator('iframe[title="Dropdown example"]');

  await frame
    .locator("body")
    .evaluate(async () => window.mount({ story: "playwright/dropdown/dropdown/Default" }));

  const dropdown = wa(frame).dropdown.byTestId("actions");

  await dropdown.selectItem("Edit");

  await expect(frame.getByTestId("events")).toHaveAttribute("data-selected", "edit");
});
