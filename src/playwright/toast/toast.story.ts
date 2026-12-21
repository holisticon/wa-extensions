import WaToast from "@awesome.me/webawesome/dist/components/toast/toast.js";
import { html } from "lit";

type Message = string | { html: string };

function stack(label: string, placement: "top-end" | "bottom-start") {
  const show = (event: Event, messages: Message[]) => {
    const toast = (event.currentTarget as HTMLElement).parentElement!.querySelector<WaToast>(
      "wa-toast",
    )!;
    for (const message of messages) {
      void toast.create(typeof message === "string" ? message : message.html, {
        duration: 0,
        allowHtml: typeof message !== "string",
      });
    }
  };

  return html`
    <section aria-label=${label}>
      <button @click=${(event: Event) => show(event, ["Saved", { html: "<b>Saved as draft</b>" }])}>
        Show messages
      </button>
      <button @click=${(event: Event) => show(event, ["Saved", "Saved"])}>Show duplicates</button>
      <button @click=${(event: Event) => show(event, ["Keep this", "Show another"])}>
        Show special messages
      </button>
      <button
        @click=${(event: Event) => {
          const toast = (event.currentTarget as HTMLElement).parentElement!.querySelector(
            "wa-toast",
          )!;
          toast.replaceWith(toast.cloneNode(false));
        }}
      >
        Replace stack
      </button>
      <wa-toast placement=${placement} data-testid="notifications"></wa-toast>
      <input hidden data-testid="dismissed" value="" />
    </section>
  `;
}

export const Independent = () => html`
  <div
    @wa-hide=${(event: Event) => {
      const item = event.target as HTMLElement;
      if (item.textContent === "Keep this") event.preventDefault();
      if (item.textContent === "Show another") {
        void (item.parentElement as WaToast).create("New notification", { duration: 0 });
      }
    }}
    @wa-after-hide=${(event: Event) => {
      const item = event.target as HTMLElement;
      const section = event
        .composedPath()
        .find((node) => node instanceof HTMLElement && node.matches("section")) as HTMLElement;
      const output = section.querySelector("input")!;
      output.value += `${item.textContent};`;
    }}
  >
    ${stack("Primary", "top-end")} ${stack("Secondary", "bottom-start")}
  </div>
`;

export const InFrame = () => html`<iframe title="Toast example" src="/"></iframe>`;
