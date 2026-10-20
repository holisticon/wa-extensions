import { html } from "lit";
import "@awesome.me/webawesome/dist/components/input/input.js";
import "@holisticon/wa-extensions/components/validity.js";

export const WithInput = ({ invalid = false }: { invalid?: boolean } = {}) => html`
  <wx-validity .invalid=${invalid}>
    <wa-input label="Name" hint="Enter your name"></wa-input>
  </wx-validity>
`;

export const Invalid = () => WithInput({ invalid: true });

export const RecordingInput = () => {
  const recordInput = (event: Event) => {
    const input = event.currentTarget as HTMLElement & { value: string };
    const recorded = document.querySelector<HTMLInputElement>('[data-testid="input-value"]')!;
    recorded.value = input.value;
  };

  return html`
    <wx-validity>
      <wa-input label="Name" @input=${recordInput}></wa-input>
    </wx-validity>
    <form hidden>
      <input data-testid="input-value" readonly value="" />
    </form>
  `;
};
