import "@awesome.me/webawesome/dist/components/select/select.js";
import "@awesome.me/webawesome/dist/components/tag/tag.js";
import { html } from "lit";

const options = (selected: string[] = [], disabled = false) => html`
  <wa-option value="de" ?selected=${selected.includes("de")}>Germany</wa-option>
  <wa-option value="nl" ?selected=${selected.includes("nl")} ?disabled=${disabled}>
    Netherlands
  </wa-option>
  <wa-option value="fr" ?selected=${selected.includes("fr")}>France</wa-option>
`;

export const Default = ({
  disabled = false,
  withClear = true,
  value = "",
  disabledOption = false,
} = {}) => html`
  <wa-select
    label="Country"
    name="country-code"
    data-testid="country"
    title="Destination"
    placeholder="Choose a country"
    ?disabled=${disabled}
    ?with-clear=${withClear}
  >
    ${options(value ? [value] : [], disabledOption)}
  </wa-select>
`;

export const Multiple = ({
  maxVisible = 0,
  disabledOption = false,
  selected = ["de", "nl"],
} = {}) => html`
  <wa-select label="Countries" multiple with-clear max-options-visible=${maxVisible}>
    ${options(selected, disabledOption)}
  </wa-select>
`;

export const Slotted = () => html`
  <wa-select with-label>
    <span slot="label">Shipping <strong>country</strong></span>
    <wa-tag slot="hint" aria-label="Nested tag">Delivery details</wa-tag>
    ${options()}
  </wa-select>
`;

export const Independent = () => html`
  <section aria-label="Shipping">${Default()}</section>
  <section aria-label="Billing">${Default()}</section>
`;

export const IndependentMultiple = () => html`
  <section aria-label="Shipping">${Multiple()}</section>
  <section aria-label="Billing">${Multiple({ selected: ["fr"] })}</section>
  <wa-tag data-testid="unrelated" with-remove>Unrelated</wa-tag>
`;

export const Nested = () => html`
  <wa-select label="Outer" data-testid="outer">
    <wa-option value="outer">Outer option</wa-option>
    <wa-select slot="hint" label="Inner" data-testid="inner">
      <wa-option value="inner">Inner option</wa-option>
    </wa-select>
  </wa-select>
`;

export const Labels = () => html`
  <wa-select label="Country">
    <wa-option value="de"><span>Germany</span></wa-option>
    <wa-option value="nl" label="The Netherlands">Holland</wa-option>
    <wa-option value="fr">Duplicate</wa-option>
    <wa-option value="be">Duplicate</wa-option>
    <wa-option value=${'quote"back\\slash'}>Escaped</wa-option>
    <wa-option value="property" .label=${"Property label"}>Other content</wa-option>
  </wa-select>
`;

export const Delayed = () => html`
  <wa-select
    label="Country"
    @wa-show=${(event: Event) => {
      const select = event.target as HTMLElement;
      if (select.querySelector("wa-option")) {
        return;
      }
      setTimeout(() => {
        const option = document.createElement("wa-option");
        option.value = "de";
        option.textContent = "Germany";
        select.append(option);
      }, 200);
    }}
  ></wa-select>
`;

export const EmptyValue = () => html`
  <wa-select label="Country" with-clear>
    <wa-option value="">No country</wa-option>
    ${options()}
  </wa-select>
`;

export const InFrame = () => html`<iframe title="Form" src="/"></iframe>`;
