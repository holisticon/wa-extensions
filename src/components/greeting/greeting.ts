import { html, LitElement, type TemplateResult } from "lit";
import { customElement, property } from "lit/decorators.js";

@customElement("wx-greeting")
export class WxGreeting extends LitElement {
  @property({ reflect: true }) accessor name = "World";

  override render(): TemplateResult {
    return html`<p>Hello, ${this.name}!</p>`;
  }
}
