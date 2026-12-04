import { html } from "lit";
import { expect, test } from "../../test/test.ts";
import { cssString } from "./locators.ts";

test("cssString preserves literal attribute values in native CSS selectors", async ({
  page,
  render,
}) => {
  for (const value of [
    "account-help",
    "",
    `quotes'"`,
    "back\\slash",
    "line\nbreak\rand\ttab",
    "control\u0001f\u001f0\u007fa",
    '", div, [data-value="',
    "Grüße 👋",
  ]) {
    await render(html`
      <div data-value=${value} data-testid="match"></div>
      <div data-value=${`${value}-suffix`} data-testid="decoy"></div>
      <div data-testid="missing-attribute"></div>
    `);

    await expect(page.locator(`[data-value=${cssString(value)}]`)).toHaveAttribute(
      "data-testid",
      "match",
    );
  }
});
