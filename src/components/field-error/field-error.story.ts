import { html } from "lit";
import "@awesome.me/webawesome/dist/components/input/input.js";
import "@awesome.me/webawesome/dist/components/textarea/textarea.js";
import "@awesome.me/webawesome/dist/components/select/select.js";
import "@awesome.me/webawesome/dist/components/option/option.js";
import "@awesome.me/webawesome/dist/components/switch/switch.js";
import "@awesome.me/webawesome/dist/components/number-input/number-input.js";
import "@awesome.me/webawesome/dist/components/known-date/known-date.js";
import "@awesome.me/webawesome/dist/components/time-input/time-input.js";
import "@awesome.me/webawesome/dist/components/radio-group/radio-group.js";
import "@awesome.me/webawesome/dist/components/radio/radio.js";
import "@awesome.me/webawesome/dist/components/checkbox-group/checkbox-group.js";
import "./field-error.ts";

export const Default = (props: { error?: string; constraintValidation?: boolean } = {}) => html`
  <form>
    <wx-field-error
      .error=${props.error ?? "Required"}
      .constraintValidation=${props.constraintValidation ?? false}
    >
      <wa-input label="Name" name="name" hint="Use your full name" required></wa-input>
    </wx-field-error>
    <button>Submit</button><button type="reset">Reset</button>
  </form>
`;

export const Rich = () => html`
  <wx-field-error error="Fallback">
    <wa-input label="Reference" hint="Find this on your letter"></wa-input>
    <span slot="error"
      >This reference is <strong>unknown</strong>. <a href="#help">Get help</a>.</span
    >
  </wx-field-error>
`;

export const CheckboxGroup = (props: { constraintValidation?: boolean } = {}) => html`
  <form>
    <wx-field-error
      error="Review your choices"
      .constraintValidation=${props.constraintValidation ?? false}
    >
      <wa-checkbox-group label="Agreements" hint="Read each agreement">
        <wa-checkbox required name="terms">Terms</wa-checkbox>
        <wa-checkbox required name="privacy">Privacy</wa-checkbox>
      </wa-checkbox-group>
    </wx-field-error>
    <button>Submit</button><button type="reset">Reset</button>
  </form>
`;

export const RadioGroup = () => html`
  <wx-field-error error="Choose a delivery method">
    <wa-radio-group label="Delivery" name="delivery">
      <wa-radio value="email" appearance="button">Email</wa-radio>
      <wa-radio value="post" appearance="button">Post</wa-radio>
    </wa-radio-group>
  </wx-field-error>
`;

export const Controls = () => html`
  <div class="wa-stack">
    <wx-field-error error="Review this value"
      ><wa-textarea label="Details" hint="Explain"></wa-textarea
    ></wx-field-error>
    <wx-field-error error="Review this value"
      ><wa-select label="Category" hint="Choose one"
        ><wa-option value="one">One</wa-option></wa-select
      ></wx-field-error
    >
    <wx-field-error error="Review this value"
      ><wa-checkbox hint="Read first">Agree</wa-checkbox></wx-field-error
    >
    <wx-field-error error="Review this value"
      ><wa-switch hint="Optional">Notifications</wa-switch></wx-field-error
    >
    <wx-field-error error="Review this value"
      ><wa-number-input label="Amount" hint="Whole numbers"></wa-number-input
    ></wx-field-error>
    <wx-field-error error="Review this value"
      ><wa-known-date label="Birthday" hint="Your date of birth"></wa-known-date
    ></wx-field-error>
    <wx-field-error error="Review this value"
      ><wa-time-input label="Time" hint="Local time"></wa-time-input
    ></wx-field-error>
  </div>
`;
