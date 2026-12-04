import "@awesome.me/webawesome/dist/components/checkbox/checkbox.js";
import { html } from "lit";

export const Default = ({ checked = false, indeterminate = false, disabled = false } = {}) => html`
  <div
    data-testid="events"
    @change=${(event: Event) => {
      const container = event.currentTarget as HTMLElement;
      container.setAttribute(
        "data-changes",
        String(Number(container.getAttribute("data-changes") ?? 0) + 1),
      );
    }}
  >
    <wa-checkbox
      data-testid="consent"
      title="Consent"
      name="accepted"
      .checked=${checked}
      .indeterminate=${indeterminate}
      ?disabled=${disabled}
      hint="Required for registration"
    >
      Accept <strong>terms</strong>
    </wa-checkbox>
  </div>
`;

export const Independent = () => html`
  <section aria-label="First">${Default()}</section>
  <section aria-label="Second">${Default()}</section>
`;
