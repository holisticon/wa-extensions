import type { Config } from "prettier";

const config: Config = {
  plugins: ["prettier-plugin-organize-imports"],
  printWidth: 100,
  proseWrap: "always",
  overrides: [
    {
      files: ["AGENTS.md", "README.md", ".changeset/*.md", "CHANGELOG.md"],
      options: { proseWrap: "never" },
    },
  ],
};

export default config;
