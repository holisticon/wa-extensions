import { nothing, render, type TemplateResult } from "lit";
import "@awesome.me/webawesome/dist/styles/webawesome.css";
import "@awesome.me/webawesome/dist/components/page/page.js";

type Story = (props: Record<string, unknown>) => TemplateResult;
type StoryModule = Record<string, Story>;
type MountParams = { story: string; props?: Record<string, unknown> };

declare global {
  interface Window {
    mount(params: MountParams): Promise<void>;
    unmount(): Promise<void>;
  }
}

const stories = import.meta.glob<StoryModule>("../../src/**/*stories.ts");
const storyPaths = Object.keys(stories);
const root = document.getElementById("root")!;
let currentStory: Story | null = null;

window.mount = async ({ story: id, props = {} }) => {
  const story = await importStory(id);
  if (story !== currentStory) {
    render(nothing, root);
  }

  render(story(props), root);
  currentStory = story;
};

window.unmount = async () => {
  render(nothing, root);
  currentStory = null;
};

function fileToStoryId(file: string): string {
  return file.replace("../../src/", "").replace(/\.stories\.ts$/, "");
}

async function importStory(id: string): Promise<Story> {
  const separator = id.lastIndexOf("/");
  const path = id.slice(0, separator);
  const name = id.slice(separator + 1);

  const matches = storyPaths.filter((file) => {
    const candidate = fileToStoryId(file);
    return candidate === path || candidate.endsWith(`/${path}`);
  });

  if (matches.length > 1) {
    throw new Error(`Ambiguous story: ${id}. Use the full path under src/.`);
  }

  const import_ = typeof matches[0] === "string" ? stories[matches[0]] : undefined;
  if (!import_) {
    throw new Error(`Unknown story: ${id}`);
  }

  const story = (await import_())[name];
  if (typeof story !== "function") {
    throw new Error(`Unknown story: ${id}`);
  }

  return story;
}
