import "@awesome.me/webawesome/dist/components/radio/radio.js";
import "@awesome.me/webawesome/dist/components/radio-group/radio-group.js";
import { html } from "lit";

const radios = (disabled = false) => html`
  <wa-radio value="standard">Standard</wa-radio>
  <wa-radio value="express" ?disabled=${disabled}>Express delivery</wa-radio>
  <wa-radio value="overnight">Overnight</wa-radio>
`;

export const Default = ({
  disabled = false,
  disabledRadio = false,
  appearance = "default",
} = {}) => html`
  <div
    data-testid="events"
    @input=${(event: Event) => {
      const el = event.currentTarget as HTMLElement;
      el.setAttribute("data-inputs", String(Number(el.getAttribute("data-inputs") ?? 0) + 1));
    }}
    @change=${(event: Event) => {
      const el = event.currentTarget as HTMLElement;
      el.setAttribute("data-changes", String(Number(el.getAttribute("data-changes") ?? 0) + 1));
    }}
  >
    <wa-radio-group
      label="Delivery"
      name="delivery-speed"
      data-testid="delivery"
      title="Shipping speed"
      ?disabled=${disabled}
      hint="Choose your delivery speed"
    >
      <wa-radio value="standard" appearance=${appearance}>Standard</wa-radio>
      <wa-radio value="express" appearance=${appearance} ?disabled=${disabledRadio}
        >Express delivery</wa-radio
      >
      <wa-radio value="overnight" appearance=${appearance}>Overnight</wa-radio>
    </wa-radio-group>
  </div>
`;

export const Slotted = () => html`
  <wa-radio-group with-label>
    <span slot="label">Delivery <strong>method</strong></span>
    ${radios()}
  </wa-radio-group>
`;

export const Independent = () => html`
  <section aria-label="Shipping">${Default()}</section>
  <section aria-label="Billing">${Default()}</section>
`;

export const Nested = () => html`
  <wa-radio-group label="Outer" data-testid="outer">
    <wa-radio value="outer">Outer choice</wa-radio>
    <wa-radio-group label="Inner" data-testid="inner">
      <wa-radio value="inner">Inner choice</wa-radio>
    </wa-radio-group>
  </wa-radio-group>
`;

export const Duplicate = () => html`
  <wa-radio-group label="Delivery">
    <wa-radio value="duplicate">Same</wa-radio>
    <wa-radio value="duplicate">Same</wa-radio>
  </wa-radio-group>
`;

export const Delayed = () => html`
  <wa-radio-group label="Delivery"></wa-radio-group>
  <button
    @click=${(event: Event) => {
      const group = (event.target as HTMLElement).parentElement!.querySelector("wa-radio-group")!;
      setTimeout(() => {
        const radio = document.createElement("wa-radio");
        radio.value = "express";
        radio.textContent = "Express delivery";
        group.append(radio);
      }, 200);
    }}
  >
    Load radios
  </button>
`;

export const InFrame = () => html`<iframe title="Radio form" src="/"></iframe>`;

export const Radio = ({ disabled = false } = {}) => html`
  <wa-radio-group label="Delivery">
    <wa-radio value="express" data-testid="express" title="Delivery speed" ?disabled=${disabled}>
      Express <strong>delivery</strong>
    </wa-radio>
  </wa-radio-group>
`;

export const RadioAriaLabel = () => html`
  <wa-radio-group label="Delivery">
    <wa-radio value="express" aria-label="Express delivery">Next day</wa-radio>
  </wa-radio-group>
`;
