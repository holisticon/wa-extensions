import "@awesome.me/webawesome/dist/components/dialog/dialog.js";
import "@awesome.me/webawesome/dist/components/button/button.js";
import "@awesome.me/webawesome/dist/components/input/input.js";
import { html } from "lit";

export const Default = ({
  id = "profile",
  withoutHeader = false,
  preventHide = false,
  lightDismiss = false,
  slotted = false,
}: {
  id?: string;
  withoutHeader?: boolean;
  preventHide?: boolean;
  lightDismiss?: boolean;
  slotted?: boolean;
} = {}) => html`
  <div data-testid="events">
    <wa-button data-dialog=${`open ${id}`}>Open editor</wa-button>
    <wa-dialog
      id=${id}
      label=${slotted ? "" : "Edit profile"}
      data-testid="editor"
      title="Profile editor"
      ?without-header=${withoutHeader}
      ?light-dismiss=${lightDismiss}
      ?with-label=${slotted}
      @wa-show=${(event: Event) => {
        (event.currentTarget as HTMLElement).parentElement!.dataset["shown"] = "true";
      }}
      @wa-hide=${(event: CustomEvent) => {
        const container = (event.currentTarget as HTMLElement).parentElement!;
        container.dataset["hideSource"] = event.detail.source.localName;
        container.dataset["headerClose"] = String(
          !!event.detail.source.closest('wa-button[part~="close-button"]'),
        );
        if (preventHide) {
          event.preventDefault();
        }
      }}
    >
      ${slotted ? html`<span slot="label">Edit <strong>profile</strong></span>` : ""}
      <p>Profile details</p>
      <wa-input label="Display name"></wa-input>
      <wa-button slot="footer" data-dialog="close">Save profile</wa-button>
    </wa-dialog>
  </div>
`;

export const Independent = () => html`
  <section aria-label="Primary">${Default({ id: "primary" })}</section>
  <section aria-label="Secondary">${Default({ id: "secondary" })}</section>
`;

export const Delayed = () => html`
  <button
    @click=${(event: Event) => {
      const container = (event.currentTarget as HTMLElement).parentElement!;
      setTimeout(() => {
        const dialog = document.createElement("wa-dialog");
        dialog.label = "Later";
        dialog.textContent = "Delayed content";
        dialog.open = true;
        container.append(dialog);
      }, 100);
    }}
  >
    Show later
  </button>
`;

export const InFrame = () => html`<iframe title="Dialog example" src="/"></iframe>`;

export const FullViewport = () => html`
  ${Default({ lightDismiss: true })}
  <style>
    wa-dialog::part(dialog) {
      animation: none !important;
      position: fixed;
      inset: 0;
      margin: 0;
      width: 100vw;
      max-width: none;
      height: 100vh;
      max-height: none;
      border: 0;
      border-radius: 0;
    }
  </style>
`;
