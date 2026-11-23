import { test as base } from "@playwright/test";
import type { TemplateResult } from "lit";

export { expect } from "@playwright/test";

interface TestFixtures {
  render(template: TemplateResult): Promise<void>;
}

export const test = base.extend<TestFixtures>({
  render: async ({ page }, use) => {
    await page.goto("/");

    const renderFn: TestFixtures["render"] = async (template) => {
      return test.step(
        "render template",
        async () => {
          await page.evaluate((template: TemplateResult) => {
            window.render(template, document.body);
          }, template);
        },
        { box: true },
      );
    };

    await use(renderFn);
  },
});
