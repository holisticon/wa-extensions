import { css } from "lit";

export const styles = css`
  :host {
    display: content;
  }

  :host[invalid] {
    --wa-form-control-border-color: var(--wa-color-danger-border-loud);
    --wa-form-control-hint-color: var(--wa-color-danger);
  }
`;
