import "@awesome.me/webawesome/dist/components/popover/popover.js";
import "@awesome.me/webawesome/dist/components/button/button.js";
import "@awesome.me/webawesome/dist/components/input/input.js";
import "@awesome.me/webawesome/dist/components/dropdown/dropdown.js";
import { html } from "lit";

export const Default = ({
  id = "details",
  nativeTrigger = false,
  preventShow = false,
  preventHide = false,
}: {
  id?: string;
  nativeTrigger?: boolean;
  preventShow?: boolean;
  preventHide?: boolean;
} = {}) => html`
  ${
    nativeTrigger
      ? html`<button id=${`${id}-trigger`}>Show details</button>`
      : html`<wa-button id=${`${id}-trigger`}>Show details</wa-button>`
  }
  <button id=${`${id}-alternate`}>Alternate trigger</button>
  <button
    @click=${(event: Event) => {
      const scope = (event.currentTarget as HTMLElement).parentElement!;
      scope.querySelector("wa-popover")!.for = `${id}-alternate`;
    }}
  >
    Change trigger
  </button>
  <section aria-label="Details scope">
    <wa-popover
      for=${`${id}-trigger`}
      data-testid="details"
      title="Additional details"
      @wa-show=${(event: Event) => {
        if (preventShow) {
          event.preventDefault();
        }
      }}
      @wa-hide=${(event: Event) => {
        (event.currentTarget as HTMLElement).dataset["hideRequested"] = "true";
        if (preventHide) {
          event.preventDefault();
        }
      }}
    >
      <p>Extra information</p>
      <wa-input label="Comment"></wa-input>
      <wa-dropdown data-testid="nested-menu">
        <button slot="trigger">Actions</button>
        <wa-dropdown-item>Action</wa-dropdown-item>
      </wa-dropdown>
      <button data-popover="close">Done</button>
    </wa-popover>
  </section>
  <button style="position: fixed; bottom: 1rem; left: 1rem">Outside</button>
`;

export const Independent = () =>
  html`<div>${Default({ id: "first" })}</div>
    <div>${Default({ id: "second" })}</div>`;

export const TriggerDiscovery = ({
  triggerId = "account-help",
}: { triggerId?: string } = {}) => html`
  <button id=${triggerId} data-testid="trigger">Account help</button>
  <button data-testid="missing-id">No ID</button>
  <button id="" data-testid="empty-id">Empty ID</button>
  <section aria-label="Primary">
    <wa-popover for=${triggerId} data-testid="matched">Account help</wa-popover>
    <wa-popover for=${`${triggerId}-extra`}>Different trigger</wa-popover>
    ${
      triggerId.toUpperCase() !== triggerId
        ? html`<wa-popover for=${triggerId.toUpperCase()}>Different case</wa-popover>`
        : ""
    }
    <wa-popover>No association</wa-popover>
  </section>
  <section aria-label="Secondary">
    <wa-popover for=${triggerId}>Another account help</wa-popover>
  </section>
`;

export const Delayed = () => html`
  <button
    id="delayed-trigger"
    @click=${(event: Event) => {
      const container = (event.currentTarget as HTMLElement).parentElement!;
      if (container.querySelector("wa-popover")) {
        return;
      }
      setTimeout(() => {
        const popover = document.createElement("wa-popover");
        popover.setAttribute("for", "delayed-trigger");
        popover.textContent = "Delayed details";
        container.append(popover);
      }, 100);
    }}
  >
    Show later
  </button>
`;

export const InitiallyOpen = () => html`
  <button id="initial-trigger">Initial trigger</button>
  <wa-popover for="initial-trigger" data-testid="details" open>Initially open</wa-popover>
`;

class PopoverExample extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: "open" }).innerHTML = `
      <button id="shadow-trigger">Show details</button>
      <wa-popover for="shadow-trigger" data-testid="details">Shadow details</wa-popover>`;
  }
}
customElements.define("popover-example", PopoverExample);
export const Shadow = () => html`<popover-example></popover-example>`;
export const InFrame = () => html`<iframe title="Popover example" src="/"></iframe>`;

export const Scrolled = () =>
  html`<div style="height: 1500px"></div>
    ${Default()}`;

export const ReplacingAnchor = ({
  nativeTrigger = false,
}: { nativeTrigger?: boolean } = {}) => html`
  ${
    nativeTrigger
      ? html`<button id="details-trigger">Show details</button>`
      : html`<wa-button id="details-trigger">Show details</wa-button>`
  }
  <wa-popover for="details-trigger" data-testid="details">
    <p>Extra information</p>
    <button
      @click=${(event: Event) => {
        const container = (event.currentTarget as HTMLElement).parentElement!;
        const popover = (event.currentTarget as HTMLElement).closest("wa-popover")!;
        const anchor = container.parentElement!.querySelector<
          HTMLButtonElement | (HTMLElement & { disabled: boolean })
        >("#details-trigger")!;
        anchor.disabled = true;
        setTimeout(async () => {
          const replacement = anchor.cloneNode(true) as typeof anchor;
          replacement.disabled = false;
          anchor.replaceWith(replacement);
          popover.for = "";
          await popover.updateComplete;
          popover.for = replacement.id;
          await popover.updateComplete;
          container.parentElement!.dataset["replaced"] = "true";
        }, 200);
      }}
    >
      Replace anchor
    </button>
  </wa-popover>
`;

export const DuplicateShadowIds = () => html`
  <button id="shadow-trigger">Document decoy</button>
  <wa-popover for="shadow-trigger" data-testid="document-details">Document details</wa-popover>
  <section aria-label="First shadow tree"><popover-example></popover-example></section>
  <section aria-label="Second shadow tree"><popover-example></popover-example></section>
`;
