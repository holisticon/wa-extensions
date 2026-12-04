import "@awesome.me/webawesome/dist/components/button/button.js";
import { html } from "lit";
import { ifDefined } from "lit/directives/if-defined.js";

export const Default = ({
  href,
  disabled = false,
  loading = false,
}: {
  href?: string;
  disabled?: boolean;
  loading?: boolean;
} = {}) => html`
  <div
    data-testid="events"
    @click=${(event: MouseEvent) => {
      const target = event.currentTarget as HTMLElement;
      target.dataset["clicks"] = String(Number(target.dataset["clicks"] ?? 0) + 1);
      target.dataset["shift"] = String(event.shiftKey);
    }}
  >
    <wa-button
      name="save-action"
      data-testid="save"
      title="Save changes"
      with-caret
      href=${ifDefined(href)}
      ?disabled=${disabled}
      ?loading=${loading}
    >
      <span slot="start">+</span><span>Save</span><span slot="end">!</span>
    </wa-button>
  </div>
`;

export const Icon = () => html`
  <wa-button
    data-testid="settings"
    @click=${(event: Event) => {
      (event.currentTarget as HTMLElement).parentElement!.querySelector("output")!.textContent =
        "Settings opened";
    }}
    ><wa-icon name="gear" library="system" label="Settings"></wa-icon
  ></wa-button>
  <output></output>
`;

export const Independent = () => html`
  <section aria-label="Primary">${Default()}</section>
  <section aria-label="Secondary">${Default({ href: "#secondary" })}</section>
`;

export const Form = () => html`
  <form
    @submit=${(event: SubmitEvent) => {
      event.preventDefault();
      const form = event.currentTarget as HTMLFormElement;
      form.dataset["submitted"] = String(new FormData(form, event.submitter).get("action"));
    }}
  >
    <wa-button type="submit" name="action" value="save">Save</wa-button>
  </form>
`;

export const Delayed = () => html`
  <button
    @click=${(event: Event) => {
      const parent = (event.target as HTMLElement).parentElement!;
      setTimeout(() => {
        const button = document.createElement("wa-button");
        button.textContent = "Later";
        button.addEventListener("click", () => {
          parent.querySelector("output")!.textContent = "Delayed action completed";
        });
        parent.append(button);
      }, 100);
    }}
  >
    Render button
  </button>
  <output></output>
`;

export const InFrame = () => html`<iframe title="Button example" src="/"></iframe>`;
