import "@awesome.me/webawesome/dist/styles/webawesome.css";
import { LitElement, nothing, render, type TemplateResult } from "lit";

type Story = (props: Record<string, unknown>) => TemplateResult;
type StoryModule = Record<string, Story>;
type MountParams = { story: string; props?: Record<string, unknown> };

declare global {
  interface Window {
    mount(params: MountParams): Promise<void>;
    unmount(): Promise<void>;
  }
}

const stories = import.meta.glob<StoryModule>("../../src/**/*.story.ts");
const storyPath = (file: string) => file.replace("../../src/", "").replace(/\.story\.ts$/, "");
const root = document.getElementById("root")!;
let currentStory: Story | undefined;

async function resolveStory(id: string): Promise<Story> {
  const separator = id.lastIndexOf("/");
  const path = id.slice(0, separator);
  const name = id.slice(separator + 1);
  const matches = Object.keys(stories).filter((file) => {
    const candidate = storyPath(file);
    return candidate === path || candidate.endsWith(`/${path}`);
  });

  if (separator < 1 || matches.length === 0) {
    throw new Error(`Unknown story: ${id}`);
  }
  if (matches.length > 1) {
    throw new Error(`Ambiguous story: ${id}. Use the full path under src/.`);
  }

  const module = await stories[matches[0]!]!();
  const story = module[name];
  if (typeof story !== "function") {
    throw new Error(`Unknown story: ${id}`);
  }
  return story;
}

// Lit's updateComplete covers one element, not its descendants. Include nested
// shadow roots so mount/update return after the imported custom elements render.
async function settleUpdates(container: ParentNode): Promise<void> {
  await Promise.all(
    Array.from(container.querySelectorAll("*")).map(async (element) => {
      if (element instanceof LitElement) {
        await element.updateComplete;
      }
      if (element.shadowRoot) {
        await settleUpdates(element.shadowRoot);
      }
    }),
  );
}

window.mount = async ({ story: id, props = {} }) => {
  const story = await resolveStory(id);
  if (currentStory !== story) {
    render(nothing, root);
  }
  // Reusing Lit's render root and the story's template preserves element
  // instances (and user-entered state) when component.update() changes props.
  render(story(props), root);
  currentStory = story;
  await settleUpdates(root);
};

window.unmount = async () => {
  render(nothing, root);
  currentStory = undefined;
};
