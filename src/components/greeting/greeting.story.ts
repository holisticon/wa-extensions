import { html } from "lit";
import { ifDefined } from "lit/directives/if-defined.js";
import "./greeting.ts";

export const Default = (props: { name?: string }) => html`
  <wx-greeting .name=${ifDefined(props.name)}></wx-greeting>
`;
