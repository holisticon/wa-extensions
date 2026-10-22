import { expect, test } from "../../../test/test.ts";
import type { WithInput } from "./validity.stories.ts";

test("renders an interactive Web Awesome input in the default slot", async ({ mount }) => {
  const component = await mount("components/validity/validity/WithInput");
  const input = component.getByRole("textbox", { name: "Name" });

  await expect(input).toBeVisible();
  await expect(component.getByText("Enter your name")).toBeVisible();
  await input.fill("Ada");
  await expect(input).toHaveValue("Ada");
});

test("reflects the invalid property to the host", async ({ mount }) => {
  const component = await mount("validity/Invalid");
  const validity = component.locator("wx-validity");

  await expect(validity).toHaveJSProperty("invalid", true);
  await expect(validity).toHaveAttribute("invalid");
});

test("updates Lit properties without replacing the element or losing input state", async ({
  mount,
}) => {
  const component = await mount<typeof WithInput>("validity/WithInput", { invalid: false });
  const validity = component.locator("wx-validity");
  const input = component.getByRole("textbox", { name: "Name" });
  await expect(validity).toHaveJSProperty("invalid", false);
  await validity.evaluate((element) => element.setAttribute("data-instance", "original"));
  await input.fill("Ada");

  await component.update({ invalid: true });

  await expect(validity).toHaveJSProperty("invalid", true);
  await expect(validity).toHaveAttribute("data-instance", "original");
  await expect(input).toHaveValue("Ada");
});

test("records events inside the browser story", async ({ mount }) => {
  const component = await mount("validity/RecordingInput");
  await component.getByRole("textbox", { name: "Name" }).fill("Ada");

  await expect(component.getByTestId("input-value")).toHaveValue("Ada");
});

test("unmounts custom elements", async ({ mount }) => {
  const component = await mount("validity/WithInput");

  await component.unmount();

  await expect(component.locator("wx-validity")).toHaveCount(0);
  await expect(component).toBeEmpty();
});

test("rejects an unknown story with a useful error", async ({ mount }) => {
  await expect(mount("validity/Missing")).rejects.toThrow("Unknown story: validity/Missing");
});
