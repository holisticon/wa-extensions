import { css, html, LitElement, type PropertyValues, type TemplateResult } from "lit";
import { customElement, property, state } from "lit/decorators.js";
import "@awesome.me/webawesome/dist/components/icon/icon.js";
import { ErrorAssociations } from "./error-associations.ts";

type Control = HTMLElement & {
  validationMessage?: string;
  willValidate?: boolean;
  form?: HTMLFormElement | null;
  updateComplete?: Promise<boolean>;
};

/** Present feedback for one Web Awesome control without owning its validity or focus. */
@customElement("wx-field-error")
export class WxFieldError extends LitElement {
  @property() accessor error = "";
  @property({ type: Boolean, attribute: "constraint-validation" }) accessor constraintValidation =
    false;
  /** Disable live announcements with announcement="off". */
  @property() accessor announcement: "polite" | "off" = "polite";
  @state() private accessor message = "";
  @state() private accessor rich = false;

  static override styles = css`
    :host {
      display: block;
    }
    :host([hidden]),
    [hidden] {
      display: none !important;
    }
    :host([data-error-visible]) ::slotted(:not([slot])) {
      --wa-form-control-border-color: var(--wa-color-danger-border-loud);
      --wa-form-control-activated-color: var(--wa-color-danger-fill-loud);
    }
    .error {
      /* Shadow-local layout: document-level Web Awesome utilities cannot reach here. */
      display: flex;
      align-items: baseline;
      gap: var(--wa-space-xs);
      margin-block-start: var(--wa-space-xs);
      color: var(--wa-color-danger-on-quiet);
      font-size: var(--wa-font-size-s);
    }
    .icon {
      flex: none;
    }
  `;

  private control: Control | undefined;
  private associations = new ErrorAssociations(this);
  private observer = new MutationObserver(() => this.schedule());
  private forms = new Set<HTMLFormElement>();
  private scheduled = false;
  private generation = 0;
  private events = ["invalid", "wa-invalid", "input", "change", "keyup", "focusout"];

  override connectedCallback(): void {
    super.connectedCallback();
    for (const name of this.events) this.addEventListener(name, this.onEvent, true);
    this.observer.observe(this, {
      subtree: true,
      childList: true,
      characterData: true,
      attributes: true,
      attributeFilter: [
        "slot",
        "required",
        "disabled",
        "readonly",
        "min",
        "max",
        "pattern",
        "minlength",
        "maxlength",
        "step",
        "form",
        "custom-error",
      ],
    });
    this.schedule();
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this.generation++;
    this.scheduled = false;
    this.observer.disconnect();
    for (const name of this.events) this.removeEventListener(name, this.onEvent, true);
    for (const form of this.forms) form.removeEventListener("reset", this.schedule);
    this.forms.clear();
    this.associations.dispose();
  }

  protected override updated(changes: PropertyValues): void {
    if (changes.has("error") || changes.has("constraintValidation")) this.schedule();
  }

  private onEvent = (event: Event): void => {
    if (!this.control || !event.composedPath().includes(this.control)) return;
    if (event.type === "invalid" && this.constraintValidation) event.preventDefault();
    this.schedule();
  };

  private schedule = (): void => {
    if (this.scheduled || !this.isConnected) return;
    this.scheduled = true;
    const generation = this.generation;
    // Capture listeners run before Web Awesome's handlers. Read on the next task,
    // after those handlers have requested their Lit updates (also true for reset).
    setTimeout(() => void this.readControl(generation), 0);
  };

  private async readControl(generation: number): Promise<void> {
    if (!this.isConnected || generation !== this.generation) return;
    const control = [...this.children].find(
      (child) => !child.hasAttribute("slot") && child.localName.startsWith("wa-"),
    ) as Control | undefined;
    if (control && !customElements.get(control.localName)) {
      void customElements.whenDefined(control.localName).then(this.schedule);
    }
    await Promise.all(this.validationControls(control).map((field) => field.updateComplete));
    if (!this.isConnected || generation !== this.generation) return;
    this.scheduled = false;
    this.synchronize(control);
  }

  private validationControls(control = this.control): Control[] {
    if (!control) return [];
    return control.localName === "wa-checkbox-group"
      ? [...control.querySelectorAll<Control>("wa-checkbox, wa-switch")]
      : [control];
  }

  private synchronize(control: Control | undefined): void {
    this.control = control;
    const fields = this.validationControls();
    this.updateFormListeners(fields);
    const { message, rich } = this.resolveFeedback(control, fields);
    this.message = message;
    this.rich = rich;
    this.toggleAttribute("data-error-visible", !!message);
    this.associations.update(control, message);
  }

  private updateFormListeners(fields: Control[]): void {
    const forms = new Set(
      fields
        .map((field) => field.form)
        .filter((form): form is HTMLFormElement => form instanceof HTMLFormElement),
    );
    for (const form of this.forms)
      if (!forms.has(form)) form.removeEventListener("reset", this.schedule);
    for (const form of forms)
      if (!this.forms.has(form)) form.addEventListener("reset", this.schedule);
    this.forms = forms;
  }

  private resolveFeedback(
    control: Control | undefined,
    fields: Control[],
  ): { message: string; rich: boolean } {
    if (!control) return { message: "", rich: false };
    if (this.constraintValidation) {
      const invalid = fields.find(
        (field) => field.willValidate && field.matches(":state(user-invalid)"),
      );
      return { message: invalid?.validationMessage ?? "", rich: false };
    }
    const slotted = [...this.children].filter((child) => child.getAttribute("slot") === "error");
    const text = slotted
      .map((child) => child.textContent ?? "")
      .join(" ")
      .trim();
    return { message: text || (this.error ?? "").trim(), rich: !!text };
  }

  override render(): TemplateResult {
    return html`
      <slot @slotchange=${this.schedule}></slot>
      <div aria-live=${this.announcement} aria-atomic="true">
        <div class="error" part="error" ?hidden=${!this.message}>
          <wa-icon
            class="icon"
            part="error-icon"
            name="circle-xmark"
            library="system"
            aria-hidden="true"
          ></wa-icon>
          <span part="error-message"
            ><slot name="error" ?hidden=${!this.rich} @slotchange=${this.schedule}></slot
            >${this.rich ? "" : this.message}</span
          >
        </div>
      </div>
    `;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    "wx-field-error": WxFieldError;
  }
}
