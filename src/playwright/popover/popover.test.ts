import { wa } from "../../../exports/playwright.ts";
import { expect, test } from "../../../test/test.ts";
import type * as stories from "./popover.story.ts";

for (const triggerId of ["account-help", `account'"[]\\\n, wa-popover, [for="help`]) {
  test(`byTrigger matches a literal trigger ID ${JSON.stringify(triggerId)}`, async ({ page }) => {
    const primary = page.getByRole("region", { name: "Primary", exact: true });

    await page.goto("/");
    await page.evaluate(
      (triggerId) =>
        window.mount({
          story: "playwright/popover/popover/TriggerDiscovery",
          props: { triggerId },
        }),
      triggerId,
    );
    const trigger = page.getByTestId("trigger");
    const popover = await wa(primary).popover.byTrigger(trigger);

    await expect(popover.root).toHaveAttribute("data-testid", "matched");
    await expect(popover.root).toHaveAttribute("for", triggerId);
    await expect(popover.root).toHaveJSProperty("open", false);
    await expect(primary.locator("button, wa-button")).toHaveCount(0);
    const ambiguous = await wa(page).popover.byTrigger(trigger);
    await expect(ambiguous.root).toHaveCount(2);
    await expect(ambiguous.root.getAttribute("for")).rejects.toThrow(/strict mode/);
  });
}

test("byTrigger captures the ID while popover discovery stays lazy through delayed rendering and replacement", async ({
  page,
}) => {
  await page.goto("/");
  await page.evaluate(() => window.mount({ story: "playwright/popover/popover/Delayed" }));
  const trigger = page.getByRole("button", { name: "Show later" });
  const popover = await wa(page).popover.byTrigger(trigger);

  await expect(popover.root).toHaveCount(0);
  await trigger.click();
  await expect(popover.root).toHaveText("Delayed details");
  await expect(popover.root).toHaveJSProperty("open", false);

  await popover.root.evaluate((element) => {
    const replacement = element.cloneNode(true) as HTMLElement;
    replacement.dataset["replacement"] = "true";
    element.replaceWith(replacement);
  });

  await expect(popover.root).toHaveAttribute("data-replacement", "true");
  await trigger.evaluate((element) => {
    element.id = "another-trigger";
  });
  await expect(popover.root).toHaveAttribute("data-replacement", "true");
  await popover.root.evaluate((element) => element.setAttribute("for", "another-trigger"));
  await expect(popover.root).toHaveCount(0);
  const reassociated = await wa(page).popover.byTrigger(trigger);
  await expect(reassociated.root).toHaveAttribute("data-replacement", "true");
});

test("byTrigger supports FrameLocator scopes", async ({ page }) => {
  await page.goto("/");
  await page.evaluate(() => window.mount({ story: "playwright/popover/popover/InFrame" }));
  const frame = page.frameLocator('iframe[title="Popover example"]');

  await frame
    .locator("body")
    .evaluate(() => window.mount({ story: "playwright/popover/popover/Default" }));
  const trigger = wa(frame).button.byName("Show details", { exact: true });
  const popover = await wa(frame).popover.byTrigger(trigger.root);

  await expect(popover.root).toHaveAttribute("data-testid", "details");
  await expect(popover.root).toHaveJSProperty("open", false);
});

test("byTrigger respects shadow-root scopes with repeated trigger IDs", async ({ page }) => {
  await page.goto("/");
  await page.evaluate(() =>
    window.mount({ story: "playwright/popover/popover/DuplicateShadowIds" }),
  );
  const second = page.getByRole("region", { name: "Second shadow tree" });
  const trigger = second.getByRole("button", { name: "Show details" });
  const popover = await wa(second).popover.byTrigger(trigger);

  await expect(popover.root).toHaveAttribute("data-testid", "details");
  await expect(popover.root).toHaveJSProperty("open", false);
  const ambiguous = await wa(page).popover.byTrigger(trigger);
  await expect(ambiguous.root).toHaveCount(3);
});

for (const nativeTrigger of [true, false]) {
  test(`byTrigger discovers through a disabled ${nativeTrigger ? "native" : "WA"} trigger without opening`, async ({
    page,
  }) => {
    await page.goto("/");
    await page.evaluate(
      (nativeTrigger) =>
        window.mount({ story: "playwright/popover/popover/Default", props: { nativeTrigger } }),
      nativeTrigger,
    );
    const trigger = nativeTrigger
      ? page.getByRole("button", { name: "Show details", exact: true })
      : wa(page).button.byName("Show details", { exact: true }).root;
    await trigger.evaluate((element) => element.setAttribute("disabled", ""));

    const popover = await wa(page).popover.byTrigger(trigger);

    await expect(popover.root).toHaveAttribute("data-testid", "details");
    await expect(popover.root).toHaveJSProperty("open", false);
    await expect(popover.parts.dialog).toBeHidden();
  });
}

test("byTrigger requires a nonempty ID and preserves trigger strictness and explicit timeouts", async ({
  page,
}) => {
  await page.goto("/");
  await page.evaluate(() => window.mount({ story: "playwright/popover/popover/TriggerDiscovery" }));

  for (const testId of ["missing-id", "empty-id"]) {
    await expect(wa(page).popover.byTrigger(page.getByTestId(testId))).rejects.toThrow(
      /nonempty id attribute/,
    );
  }
  await expect(wa(page).popover.byTrigger(page.locator("button"))).rejects.toThrow(/strict mode/);
  await expect(
    wa(page).popover.byTrigger(page.getByTestId("absent"), { timeout: 100 }),
  ).rejects.toThrow(/Timeout/);
});

for (const nativeTrigger of [true, false]) {
  test(`trigger dismissal retries when a ${nativeTrigger ? "native" : "WA"} anchor is replaced during actionability waiting`, async ({
    mount,
  }) => {
    const root = await mount<typeof stories.ReplacingAnchor>(
      "playwright/popover/popover/ReplacingAnchor",
      { nativeTrigger },
    );

    await root.getByRole("button", { name: "Show details", exact: true }).click();

    const popover = wa(root).popover.byTestId("details");

    await expect(popover.parts.body).toBeVisible();

    await root.getByRole("button", { name: "Replace anchor" }).click();

    await expect(popover.root).toHaveJSProperty("open", true);

    await popover.close({ via: "trigger", timeout: 2_000 });

    await expect(root).toHaveAttribute("data-replaced", "true");
    await expect(popover.parts.dialog).toBeHidden();
  });
}

for (const via of ["trigger", "light-dismiss"] as const) {
  test(`${via} stays in the owning shadow tree with duplicate anchor IDs`, async ({ mount }) => {
    const root = await mount("playwright/popover/popover/DuplicateShadowIds");
    const first = root.getByRole("region", { name: "First shadow tree" });
    const second = root.getByRole("region", { name: "Second shadow tree" });

    await second.getByRole("button", { name: "Show details" }).click();

    const popover = wa(second).popover.byTestId("details");

    await expect(popover.parts.body).toBeVisible();

    await popover.close({ via, timeout: 2_000 });

    await expect(popover.parts.dialog).toBeHidden();
    await expect(wa(first).popover.byTestId("details").root).toHaveJSProperty("open", false);

    await root.getByRole("button", { name: "Document decoy" }).click();

    const documentPopover = wa(root).popover.byTestId("document-details");

    await expect(documentPopover.parts.body).toBeVisible();

    await documentPopover.close({ via, timeout: 2_000 });

    await expect(documentPopover.parts.dialog).toBeHidden();
  });
}

test("trigger dismissal escapes quotes and selector syntax in anchor IDs", async ({ mount }) => {
  const root = await mount<typeof stories.Default>("playwright/popover/popover/Default", {
    id: `details'"[]\\`,
  });

  await root.getByRole("button", { name: "Show details", exact: true }).click();

  const popover = wa(root).popover.byTestId("details");

  await popover.close({ via: "trigger" });

  await expect(popover.parts.dialog).toBeHidden();
});

for (const via of ["trigger", "light-dismiss"] as const) {
  for (const nativeTrigger of [true, false]) {
    test(`${via} dismissal supports ${nativeTrigger ? "native" : "WA"} anchors outside the scope`, async ({
      mount,
    }) => {
      const root = await mount<typeof stories.Default>("playwright/popover/popover/Default", {
        nativeTrigger,
      });
      const popover = wa(root.getByRole("region", { name: "Details scope" })).popover.byTestId(
        "details",
      );

      await popover.close({ via });

      for (let cycle = 0; cycle < 2; cycle++) {
        await root.getByRole("button", { name: "Show details", exact: true }).click();

        await expect(popover.parts.body).toBeVisible();

        await popover.close({ via, timeout: 2_000 });

        await expect(popover.parts.dialog).toBeHidden();

        await popover.close({ via });

        await expect(popover.root).toHaveJSProperty("open", false);
      }
    });
  }

  test(`preserves canceled popover dismissal via ${via}`, async ({ mount }) => {
    const root = await mount<typeof stories.Default>("playwright/popover/popover/Default", {
      preventHide: true,
    });

    await root.getByRole("button", { name: "Show details", exact: true }).click();

    const popover = wa(root).popover.byTestId("details");

    await popover.close({ via });

    await expect(popover.root).toHaveAttribute("data-hide-requested", "true");
    await expect(popover.root).toHaveJSProperty("open", true);
    await expect(popover.parts.body).toBeVisible();
  });
}

test("trigger dismissal follows a changed association", async ({ mount }) => {
  const root = await mount("playwright/popover/popover/Default");

  await root.getByRole("button", { name: "Change trigger" }).click();
  await root.getByRole("button", { name: "Alternate trigger" }).click();

  const popover = wa(root).popover.byTestId("details");

  await expect(popover.parts.body).toBeVisible();

  await popover.close({ via: "trigger" });

  await expect(popover.parts.dialog).toBeHidden();
});

test("trigger dismissal preserves disabled-anchor actionability and explicit timeouts", async ({
  mount,
}) => {
  const root = await mount("playwright/popover/popover/Default");

  await wa(root).button.byName("Show details", { exact: true }).click();
  await root
    .locator("#details-trigger")
    .evaluate((element) => element.setAttribute("disabled", ""));

  const popover = wa(root).popover.byTestId("details");

  await expect(popover.close({ via: "trigger", timeout: 100 })).rejects.toThrow(/Timeout/);
  await expect(popover.parts.body).toBeVisible();
});

test("light dismissal works after scrolling and does not click the anchor", async ({ mount }) => {
  const root = await mount("playwright/popover/popover/Scrolled");
  const trigger = wa(root).button.byName("Show details", { exact: true });

  await trigger.root.evaluate((element) => {
    element.addEventListener("click", () => {
      (element as HTMLElement).dataset["clicks"] = String(
        Number((element as HTMLElement).dataset["clicks"] ?? 0) + 1,
      );
    });
  });
  await trigger.click();

  const popover = wa(root).popover.byTestId("details");

  await expect(popover.parts.body).toBeVisible();

  await popover.close({ via: "light-dismiss" });

  await expect(popover.parts.dialog).toBeHidden();
  await expect(trigger.root).toHaveAttribute("data-clicks", "1");
});

test("popover discovery stays lazy and scoped without inferring the trigger's name", async ({
  mount,
}) => {
  const root = await mount("playwright/popover/popover/Default");
  const scope = root.getByRole("region", { name: "Details scope" });

  for (const popover of [
    wa(scope).popover.byTestId("details"),
    wa(scope).popover.byTitle("Additional details"),
    wa(scope).popover.byText("Extra information", { exact: true }),
    wa(scope).popover.from(scope.locator("wa-popover")),
  ]) {
    await expect(popover.root).toHaveAttribute("for", "details-trigger");
  }

  await expect(wa(scope).popover.byTestId("details").parts.dialog).toBeHidden();
  await expect(wa(scope).popover.byText("Show details").root).toHaveCount(0);
});

for (const nativeTrigger of [true, false]) {
  test(`dismisses and reopens using an external ${nativeTrigger ? "native" : "WA"} trigger`, async ({
    mount,
  }) => {
    const root = await mount<typeof stories.Default>("playwright/popover/popover/Default", {
      nativeTrigger,
    });
    const popover = wa(root.getByRole("region", { name: "Details scope" })).popover.byTestId(
      "details",
    );

    await popover.close();

    for (let cycle = 0; cycle < 2; cycle++) {
      const trigger = root.getByRole("button", { name: "Show details", exact: true });
      await trigger.click();

      await expect(popover.parts.body).toBeVisible();

      for (const name of ["dialog", "popup", "popup__popup", "popup__arrow"] as const) {
        await expect(popover.parts[name]).toHaveCount(1);
      }

      await wa(popover.root).input.byLabel("Comment").fill("Example");

      await expect(wa(popover.root).input.byLabel("Comment").parts.input).toHaveValue("Example");

      await popover.close();

      await expect(popover.parts.dialog).toBeHidden();
      await expect(popover.root).toHaveAttribute("data-hide-requested", "true");

      await popover.close();
    }
  });
}

test("outside clicks, declarative close and changed anchor associations retain native behavior", async ({
  mount,
}) => {
  const root = await mount("playwright/popover/popover/Default");
  const popover = wa(root).popover.byTestId("details");

  await root.getByRole("button", { name: "Show details", exact: true }).click();
  await root.getByRole("button", { name: "Done", exact: true }).click();

  await expect(popover.parts.dialog).toBeHidden();

  await root.getByRole("button", { name: "Show details", exact: true }).click();
  await root.getByRole("button", { name: "Outside", exact: true }).click();

  await expect(popover.parts.dialog).toBeHidden();

  await root.getByRole("button", { name: "Change trigger" }).click();
  await root.getByRole("button", { name: "Alternate trigger" }).click();

  await expect(popover.parts.body).toBeVisible();
});

test("show and hide cancellation remain owned by the application", async ({ mount }) => {
  let root = await mount<typeof stories.Default>("playwright/popover/popover/Default", {
    preventShow: true,
  });

  await root.getByRole("button", { name: "Show details", exact: true }).click();

  await expect(wa(root).popover.byTestId("details").parts.dialog).toBeHidden();

  root = await mount<typeof stories.Default>("playwright/popover/popover/Default", {
    preventHide: true,
  });
  await root.getByRole("button", { name: "Show details", exact: true }).click();

  const popover = wa(root).popover.byTestId("details");

  await popover.close();

  await expect(popover.root).toHaveAttribute("data-hide-requested", "true");
  await expect(popover.parts.body).toBeVisible();
});

test("Escape dismisses the topmost overlay before the popover", async ({ mount }) => {
  const root = await mount("playwright/popover/popover/Default");

  await root.getByRole("button", { name: "Show details", exact: true }).click();

  const popover = wa(root).popover.byTestId("details");
  const dropdown = wa(popover.root).dropdown.byTestId("nested-menu");

  await dropdown.open();

  await expect(dropdown.parts.menu).toBeVisible();

  await popover.close();

  await expect(dropdown.parts.menu).toBeHidden();
  await expect(popover.parts.body).toBeVisible();

  await popover.close();

  await expect(popover.parts.dialog).toBeHidden();
});

test("popover locators survive replacement and preserve strictness", async ({ mount, page }) => {
  const popover = wa(page).popover.byTestId("details");

  await mount("playwright/popover/popover/Default");
  await popover.root.evaluate((el) => el.replaceWith(el.cloneNode(true)));
  await page.getByRole("button", { name: "Show details", exact: true }).click();
  await popover.close();

  await expect(popover.parts.dialog).toBeHidden();

  const root = await mount("playwright/popover/popover/Independent");

  await expect(wa(root).popover.byTestId("details").close()).rejects.toThrow(/strict mode/);
});

test("waits for delayed rendering", async ({ mount }) => {
  const root = await mount("playwright/popover/popover/Delayed");
  const popover = wa(root).popover.byText("Delayed details");

  await root.getByRole("button", { name: "Show later" }).click();
  await popover.parts.dialog.waitFor({ state: "attached" });
  await root.getByRole("button", { name: "Show later" }).click();

  await expect(popover.parts.body).toBeVisible();

  await popover.close();

  await expect(popover.parts.dialog).toBeHidden();
});

test("anchor lookup and helper scoping work inside an open shadow root", async ({ mount }) => {
  const root = await mount("playwright/popover/popover/Shadow");
  const popover = wa(root.locator("popover-example")).popover.byTestId("details");

  for (const via of ["escape", "trigger", "light-dismiss"] as const) {
    await root.getByRole("button", { name: "Show details" }).click();

    await expect(popover.parts.body).toBeVisible();

    await popover.close({ via });

    await expect(popover.parts.dialog).toBeHidden();
  }
});

test("preserves Web Awesome 3.14's native Escape behavior for initially-open popovers", async ({
  mount,
}) => {
  const root = await mount("playwright/popover/popover/InitiallyOpen");
  const popover = wa(root).popover.byTestId("details");

  await expect(popover.parts.body).toBeVisible();

  // This version's initial-render path does not install its Escape handler.
  await popover.parts.dialog.press("Escape");

  await expect(popover.parts.body).toBeVisible();

  await popover.close();

  await expect(popover.parts.body).toBeVisible();

  await popover.close({ via: "light-dismiss" });

  await expect(popover.parts.body).toBeVisible();

  await popover.close({ via: "trigger" });

  await expect(popover.parts.dialog).toBeHidden();
});

test("supports FrameLocator scopes", async ({ mount, page }) => {
  await mount("playwright/popover/popover/InFrame");

  const frame = page.frameLocator('iframe[title="Popover example"]');

  await frame
    .locator("body")
    .evaluate(async () => window.mount({ story: "playwright/popover/popover/Default" }));

  const popover = wa(frame).popover.byTestId("details");

  for (const via of ["escape", "trigger", "light-dismiss"] as const) {
    await wa(frame).button.byName("Show details", { exact: true }).click();

    await expect(popover.parts.body).toBeVisible();

    await popover.close({ via });

    await expect(popover.parts.dialog).toBeHidden();
  }
});
