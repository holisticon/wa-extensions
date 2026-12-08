import "@awesome.me/webawesome/dist/components/tag/tag.js";
import { html } from "lit";

export const Standalone = () => html`
  <wa-tag
    with-remove
    data-testid="standalone-tag"
    @wa-remove=${(event: Event) => {
      const input = (event.target as HTMLElement).parentElement!.querySelector("input")!;
      input.value = "removed";
    }}
    >Standalone</wa-tag
  >
  <input hidden data-testid="tag-event" value="" />
`;
