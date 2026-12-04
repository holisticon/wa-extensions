import "@awesome.me/webawesome/dist/components/dropdown/dropdown.js";
import "@awesome.me/webawesome/dist/components/button/button.js";
import { html } from "lit";
import { ifDefined } from "lit/directives/if-defined.js";

export const Default = ({
  nativeTrigger = false,
  disabled = false,
  keepOpen = false,
  preventHide = false,
  direction,
}: {
  nativeTrigger?: boolean;
  disabled?: boolean;
  keepOpen?: boolean;
  preventHide?: boolean;
  direction?: "rtl" | "ltr";
} = {}) => html`
  <div data-testid="events">
    <wa-dropdown
      dir=${ifDefined(direction)}
      data-testid="actions"
      title="File actions"
      @wa-select=${(event: CustomEvent) => {
        if (keepOpen) {
          event.preventDefault();
        }
        const events = (event.currentTarget as HTMLElement).parentElement!;
        events.dataset["selected"] = event.detail.item.value;
        events.dataset["selections"] = String(Number(events.dataset["selections"] ?? 0) + 1);
      }}
      @wa-hide=${(event: Event) => {
        (event.currentTarget as HTMLElement).dataset["hideRequested"] = "true";
        if (preventHide) {
          event.preventDefault();
        }
      }}
    >
      ${
        nativeTrigger
          ? html`<button slot="trigger" ?disabled=${disabled}>Options</button>`
          : html`<wa-button slot="trigger" ?disabled=${disabled}>Options</wa-button>`
      }
      <wa-dropdown-item value="edit" data-testid="edit" title="Edit document"
        >Edit</wa-dropdown-item
      >
      <wa-dropdown-item type="checkbox" value="grid">Show grid</wa-dropdown-item>
      <wa-dropdown-item value="blocked" disabled>Blocked</wa-dropdown-item>
      <wa-dropdown-item value="link" href="#destination">Visit</wa-dropdown-item>
      <wa-dropdown-item data-testid="export" value="export">
        Export
        <wa-dropdown-item slot="submenu" value="pdf" data-testid="pdf">PDF</wa-dropdown-item>
        <wa-dropdown-item slot="submenu" value="png">PNG</wa-dropdown-item>
      </wa-dropdown-item>
    </wa-dropdown>
  </div>
`;

export const Independent = () => html`
  <section aria-label="Primary">${Default()}</section>
  <section aria-label="Secondary">${Default()}</section>
`;

export const RightToLeft = () => Default({ direction: "rtl" });
export const InheritedDirection = () => html`<div dir="rtl">${Default()}</div>`;

export const Delayed = () => html`
  <wa-dropdown
    data-testid="actions"
    @wa-show=${(event: Event) => {
      const dropdown = event.target as HTMLElement;
      if (dropdown.querySelector("wa-dropdown-item")) {
        return;
      }
      setTimeout(() => {
        const item = document.createElement("wa-dropdown-item");
        item.value = "later";
        item.textContent = "Later";
        dropdown.append(item);
      }, 100);
    }}
    @wa-select=${(event: CustomEvent) => {
      (event.currentTarget as HTMLElement).dataset["selected"] = event.detail.item.value;
    }}
    ><button slot="trigger">Options</button></wa-dropdown
  >
`;

export const InFrame = () => html`<iframe title="Dropdown example" src="/"></iframe>`;
