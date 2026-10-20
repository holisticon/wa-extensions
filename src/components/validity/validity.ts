import { html, LitElement, type TemplateResult } from "lit";
import { customElement, property } from "lit/decorators.js";
import { styles } from "./validity.styles.ts";

@customElement("wx-validity")
export class WxValidity extends LitElement {
  static override styles = styles;

  @property({ reflect: true }) accessor invalid = false;

  override render(): TemplateResult {
    return html`<slot></slot>`;
  }
}
