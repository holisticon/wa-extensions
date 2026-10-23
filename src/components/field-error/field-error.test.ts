import { expect, test } from "../../../test/test.ts";
import type { WxFieldError } from "./field-error.ts";

test("custom errors preserve the actual input's description", async ({ mount }) => {
  const root = await mount("field-error/Default");
  const field = root.locator("wx-field-error");
  const input = root.getByRole("textbox");
  await expect(field.locator('[part="error"]')).toBeVisible();
  await expect(input).toHaveAccessibleDescription("Use your full name Required");
  await expect(input).toHaveAttribute("aria-invalid", "true");
  await field.evaluate((element: WxFieldError) => {
    element.error = "";
  });
  await expect(field.locator('[part="error"]')).toBeHidden();
  await expect(input).toHaveAccessibleDescription("Use your full name");
  await expect(input).not.toHaveAttribute("aria-invalid", "true");
});

test("element-reference descriptions survive error updates and cleanup", async ({
  mount,
  page,
  browserName,
}) => {
  const root = await mount("field-error/Default", { error: "" });
  const field = root.locator("wx-field-error");
  const input = root.getByRole("textbox");
  await expect(field.locator('[part="error"]')).toBeHidden();
  await input.evaluate((element) => {
    const description = document.createElement("span");
    description.hidden = true;
    description.textContent = "Caller description";
    element.getRootNode().appendChild(description);
    element.ariaDescribedByElements = [description];
  });
  for (const message of ["Server error", "Updated error"]) {
    await field.evaluate((element: WxFieldError, error) => {
      element.error = error;
    }, message);
    await expect
      .poll(() =>
        input.evaluate((element) =>
          element.ariaDescribedByElements?.map((node) => node.textContent),
        ),
      )
      .toEqual(["Caller description", message]);
    if (browserName === "chromium") {
      const session = await page.context().newCDPSession(page);
      try {
        const tree = await session.send("Accessibility.getFullAXTree");
        const textbox = tree.nodes.find((node) => node.role?.value === "textbox");
        expect(textbox?.description?.value).toBe(`Caller description ${message}`);
      } finally {
        await session.detach();
      }
    }
  }
  await input.evaluate((element) => {
    const extra = document.createElement("span");
    extra.hidden = true;
    extra.textContent = "Additional description";
    element.getRootNode().appendChild(extra);
    element.ariaDescribedByElements = [...element.ariaDescribedByElements!, extra];
  });
  await field.evaluate((element: WxFieldError) => {
    element.error = "";
  });
  await expect
    .poll(() =>
      input.evaluate((element) => element.ariaDescribedByElements?.map((node) => node.textContent)),
    )
    .toEqual(["Caller description", "Additional description"]);
  await expect(field.locator('[slot="description"]')).toHaveCount(0);
});

test("caller ARIA changes are retained while errors are active and after cleanup", async ({
  mount,
}) => {
  const root = await mount("field-error/Default");
  const field = root.locator("wx-field-error");
  const input = root.getByRole("textbox");
  await expect(input).toHaveAccessibleDescription("Use your full name Required");
  await input.evaluate((element) => {
    const extra = document.createElement("span");
    extra.id = "caller-note";
    extra.textContent = "Caller note";
    extra.hidden = true;
    element.getRootNode().appendChild(extra);
    element.setAttribute(
      "aria-describedby",
      `${element.getAttribute("aria-describedby")} caller-note`,
    );
    element.setAttribute("aria-invalid", "spelling");
  });
  await field.evaluate((element: WxFieldError) => {
    element.error = "Updated error";
  });
  await expect(input).toHaveAccessibleDescription("Use your full name Caller note Updated error");
  await expect(input).toHaveAttribute("aria-invalid", "true");
  await field.evaluate((element: WxFieldError) => {
    element.error = "";
  });
  await expect(input).toHaveAccessibleDescription("Use your full name Caller note");
  await expect(input).toHaveAttribute("aria-describedby", "hint caller-note");
  await expect(input).toHaveAttribute("aria-invalid", "spelling");
});

test("unchanged feedback does not rewrite ARIA attributes", async ({ mount }) => {
  const root = await mount("field-error/Default");
  const input = root.getByRole("textbox");
  await expect(input).toHaveAccessibleDescription("Use your full name Required");
  const mutations = await input.evaluate(async (element) => {
    await new Promise((resolve) => setTimeout(resolve, 0));
    const records: MutationRecord[] = [];
    const observer = new MutationObserver((changes) => records.push(...changes));
    observer.observe(element, {
      attributes: true,
      attributeFilter: ["aria-invalid", "aria-describedby"],
    });
    element.dispatchEvent(
      new KeyboardEvent("keyup", { key: "Shift", bubbles: true, composed: true }),
    );
    await new Promise((resolve) => setTimeout(resolve, 0));
    observer.disconnect();
    return records.length;
  });
  expect(mutations).toBe(0);
});

test("rich errors update and fall back when empty", async ({ mount }) => {
  const root = await mount("field-error/Rich");
  const message = root.locator('[part="error"]');
  await expect(root.locator('[slot="error"]')).toContainText("unknown");
  await root.locator('[slot="error"]').evaluate((element) => {
    element.textContent = "Changed";
  });
  await expect(root.getByRole("textbox")).toHaveAccessibleDescription(
    "Find this on your letter Changed",
  );
  await root.locator('[slot="error"]').evaluate((element) => {
    element.textContent = " ";
  });
  await expect(message).toContainText("Fallback");
});

test("constraints follow interaction, suppress popups, and reset", async ({ mount }) => {
  const root = await mount("field-error/Default", { constraintValidation: true });
  const message = root.locator('[part="error"]');
  await expect(message).toBeHidden();
  await root.getByRole("button", { name: "Submit", exact: true }).click();
  await expect(message).toBeVisible();
  const canceled = await root.locator("wa-input").evaluate((element) => {
    const event = new Event("invalid", { cancelable: true });
    element.dispatchEvent(event);
    return event.defaultPrevented;
  });
  expect(canceled).toBe(true);
  await root.getByRole("textbox").fill("Ada");
  await expect(message).toBeHidden();
  await root.getByRole("button", { name: "Reset", exact: true }).click();
  await expect(message).toBeHidden();
});

test("checkbox groups show the first invalid child's message", async ({ mount }) => {
  const root = await mount("field-error/CheckboxGroup", { constraintValidation: true });
  await root.locator("wa-checkbox").evaluateAll((elements) => {
    elements.forEach((element, index) =>
      (element as HTMLElement & { setCustomValidity(message: string): void }).setCustomValidity(
        index ? "Privacy error" : "Terms error",
      ),
    );
  });
  await root.getByRole("button", { name: "Submit", exact: true }).click();
  await expect(root.locator('[part="error"]')).toContainText("Terms error");
  await root
    .locator("wa-checkbox")
    .first()
    .evaluate((element) => {
      (element as HTMLElement & { setCustomValidity(message: string): void }).setCustomValidity("");
    });
  await root.locator("wa-checkbox").first().click();
  await expect(root.locator('[part="error"]')).toContainText("Privacy error");
});

test("custom feedback does not change validity or focus and survives reset", async ({ mount }) => {
  const root = await mount("field-error/Default", { error: "" });
  await root.getByRole("textbox").fill("Ada");
  const field = root.locator("wx-field-error");
  await field.evaluate((element: WxFieldError) => {
    element.error = "Server error";
    element.announcement = "off";
  });
  await expect(root.getByRole("textbox")).toBeFocused();
  expect(
    await root
      .locator("wa-input")
      .evaluate((element) => (element as HTMLElement & { validity: ValidityState }).validity.valid),
  ).toBe(true);
  await expect(field.locator('[aria-live="off"]')).toBeAttached();
  await root.getByRole("button", { name: "Reset", exact: true }).click();
  await expect(field.locator('[part="error"]')).toContainText("Server error");
});

test("all radio options inherit error styling and cleanup restores descriptions", async ({
  mount,
}) => {
  const root = await mount("field-error/RadioGroup");
  const radios = root.getByRole("radio");
  await expect(radios).toHaveCount(2);
  await expect(radios.first()).toHaveAccessibleDescription("Choose a delivery method");
  const colors = await root.locator("wa-radio").evaluateAll((elements) =>
    elements.map((element) => {
      const style = getComputedStyle(element);
      return [
        style.getPropertyValue("--wa-form-control-border-color").trim(),
        style.getPropertyValue("--wa-color-danger-border-loud").trim(),
      ];
    }),
  );
  for (const [actual, danger] of colors) {
    expect(actual).toBeTruthy();
    expect(actual).toBe(danger);
  }
  const restored = await root.locator("wx-field-error").evaluate((element) => {
    const group = element.querySelector("wa-radio-group")!;
    const groupControl = group.shadowRoot!.querySelector('[role="radiogroup"]')!;
    const radios = [...group.querySelectorAll("wa-radio")];
    element.remove();
    return [group, groupControl, ...radios].map((target) => ({
      invalid: target.getAttribute("aria-invalid"),
      describedBy: target.getAttribute("aria-describedby"),
      mirrors: (target.getRootNode() as ParentNode).querySelectorAll('[id^="wx-field-error-"]')
        .length,
    }));
  });
  expect(restored).toEqual([
    { invalid: null, describedBy: null, mirrors: 0 },
    { invalid: null, describedBy: "hint", mirrors: 0 },
    { invalid: null, describedBy: null, mirrors: 0 },
    { invalid: null, describedBy: null, mirrors: 0 },
  ]);
  await expect(root.locator("wx-field-error")).toHaveCount(0);
});

test("switching modes ignores rich errors and restores them on return", async ({ mount }) => {
  const root = await mount("field-error/Rich");
  const wrapper = root.locator("wx-field-error");
  await expect(root.getByRole("textbox")).toHaveAccessibleDescription(/unknown/);
  await wrapper.evaluate((element: WxFieldError) => {
    element.constraintValidation = true;
  });
  await expect(wrapper.locator('[part="error"]')).toBeHidden();
  await expect(root.getByRole("textbox")).toHaveAccessibleDescription("Find this on your letter");
  await wrapper.evaluate((element: WxFieldError) => {
    element.constraintValidation = false;
  });
  await expect(wrapper.locator('[part="error"]')).toBeVisible();
  await expect(root.getByRole("textbox")).toHaveAccessibleDescription(/unknown/);
});

test("reconnection and control replacement restore owned state", async ({ mount }) => {
  const root = await mount("field-error/Default");
  await expect(root.getByRole("textbox")).toHaveAttribute("aria-invalid", "true");
  const cleaned = await root.locator("wx-field-error").evaluate((element) => {
    const parent = element.parentElement!;
    const control = element.querySelector("wa-input")!;
    element.remove();
    const clean =
      control.shadowRoot!.querySelector("input")!.getAttribute("aria-describedby") === "hint";
    parent.prepend(element);
    return clean;
  });
  expect(cleaned).toBe(true);
  await expect(root.getByRole("textbox")).toHaveAccessibleDescription(
    "Use your full name Required",
  );
  await root.locator("wa-input").evaluate((element) => {
    const replacement = document.createElement("wa-input");
    replacement.setAttribute("label", "Replacement");
    element.replaceWith(replacement);
  });
  await expect(root.getByRole("textbox", { name: "Replacement" })).toHaveAccessibleDescription(
    "Required",
  );
});

test("native submission remains blocked and event listeners still run", async ({ mount }) => {
  const root = await mount("field-error/Default", { constraintValidation: true });
  const result = await root.locator("form").evaluate((form) => {
    let submitted = false;
    let notified = false;
    form.addEventListener("submit", (event) => {
      event.preventDefault();
      submitted = true;
    });
    form.addEventListener(
      "invalid",
      () => {
        notified = true;
      },
      true,
    );
    (form as HTMLFormElement).requestSubmit();
    return { submitted, notified };
  });
  expect(result).toEqual({ submitted: false, notified: true });
});

test("common controls keep hints visible and describe errors", async ({ mount }) => {
  const root = await mount("field-error/Controls");
  await expect(root.locator('[part="error"]')).toHaveCount(7);
  for (const [control, hint] of [
    ["wa-textarea", "Explain"],
    ["wa-select", "Choose one"],
    ["wa-checkbox", "Read first"],
    ["wa-switch", "Optional"],
    ["wa-number-input", "Whole numbers"],
    ["wa-known-date", "Your date of birth"],
    ["wa-time-input", "Local time"],
  ] as const) {
    const host = root.locator(control);
    await expect(host).toHaveAttribute("aria-invalid", "true");
    await expect(host).toHaveAccessibleDescription("Review this value");
    await expect(host.locator('[part="hint"]')).toHaveText(hint);
    await expect(host.locator('[part="hint"]')).toBeVisible();
    const interactive =
      control === "wa-time-input"
        ? host.getByRole("group")
        : host
            .locator("input:not([type=hidden]):not([aria-hidden=true]), textarea, [role=combobox]")
            .first();
    await expect(interactive).toHaveAttribute("aria-invalid", "true");
    await expect(interactive).toHaveAccessibleDescription(
      control === "wa-time-input" ? "Review this value" : new RegExp(`${hint}.*Review this value`),
    );
  }
});

test("external form resets and disabled constraint fields clear presentation", async ({
  mount,
}) => {
  const root = await mount("field-error/Default", { constraintValidation: true });
  await root.locator("wa-input").evaluate((element) => {
    const form = element.closest("form")!;
    form.id = "external-form";
    element.setAttribute("form", form.id);
    form.after(element.parentElement!);
  });
  await root.getByRole("button", { name: "Submit", exact: true }).click();
  await expect(root.locator('[part="error"]')).toBeVisible();
  await root.getByRole("button", { name: "Reset", exact: true }).click();
  await expect(root.locator('[part="error"]')).toBeHidden();
  await root.getByRole("button", { name: "Submit", exact: true }).click();
  await expect(root.locator('[part="error"]')).toBeVisible();
  await root.locator("wa-input").evaluate((element) => element.setAttribute("disabled", ""));
  await expect(root.locator('[part="error"]')).toBeHidden();
});

test("radio-group constraint errors disappear when an option is selected", async ({ mount }) => {
  const root = await mount("field-error/RadioGroup");
  await root.locator("wx-field-error").evaluate((element: WxFieldError) => {
    element.constraintValidation = true;
    element.querySelector("wa-radio-group")!.setAttribute("required", "");
  });
  await expect(root.locator('[part="error"]')).toBeHidden();
  await root.locator("wa-radio-group").evaluate((element) => {
    (element as HTMLElement & { reportValidity(): boolean }).reportValidity();
  });
  await expect(root.locator('[part="error"]')).toBeVisible();
  await root.getByRole("radio", { name: "Email" }).click();
  await expect(root.locator('[part="error"]')).toBeHidden();
});
