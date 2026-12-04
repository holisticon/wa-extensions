import "@awesome.me/webawesome/dist/components/input/input.js";
import type WaInput from "@awesome.me/webawesome/dist/components/input/input.js";
import { html } from "lit";

const record = (event: Event) => {
  const container = event.currentTarget as HTMLElement;
  const name = `data-${event.type}`;
  container.setAttribute(name, String(Number(container.getAttribute(name) ?? 0) + 1));
};

export const Default = ({
  type = "email",
  disabled = false,
  readonly = false,
  withClear = true,
  passwordToggle = false,
}: {
  type?: WaInput["type"];
  disabled?: boolean;
  readonly?: boolean;
  withClear?: boolean;
  passwordToggle?: boolean;
} = {}) => html`
  <div data-testid="events" @input=${record} @change=${record} @wa-clear=${record}>
    <wa-input
      label="Email"
      name="email-address"
      data-testid="email"
      title="Contact email"
      placeholder="you@example.com"
      type=${type}
      ?disabled=${disabled}
      ?readonly=${readonly}
      ?with-clear=${withClear}
      ?password-toggle=${passwordToggle}
    ></wa-input>
    <button>Outside</button>
  </div>
`;

export const Slotted = () => html`
  <wa-input with-label placeholder="Email address">
    <span slot="label">Contact <strong>email</strong></span>
    <button slot="end" aria-label="Nested action">Help</button>
  </wa-input>
`;

export const Independent = () => html`
  <section aria-label="Work">${Default()}</section>
  <section aria-label="Home">${Default()}</section>
`;

export const InFrame = () => html`<iframe title="Input form" src="/"></iframe>`;
