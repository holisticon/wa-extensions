import "@awesome.me/webawesome/dist/components/badge/badge.js";
import "@awesome.me/webawesome/dist/components/button/button.js";
import { html } from "lit";

export const Default = () => html`
  <wa-badge data-testid="new" title="Notification status">
    <span slot="start">+</span><span>New</span><span slot="end">!</span>
  </wa-badge>
`;

export const WithButton = () => html`
  <wa-button>
    Requests
    <wa-badge pill>30</wa-badge>
  </wa-button>
`;
