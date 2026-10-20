import { defineConfig, type ReporterDescription } from "@playwright/test";

const CI = !!process.env["CI"];
const reportDir = `./reports`;
const galleryURL = "http://127.0.0.1:3100/playwright/gallery/index.html";

const localReporters: ReporterDescription[] = [
  ["list"],
  ["html", { outputFolder: `${reportDir}/html-report` }],
];
const ciReporters: ReporterDescription[] = [
  ["dot"],
  ["html", { outputFolder: `${reportDir}/html-report` }],
  ["github"],
];

export default defineConfig({
  testDir: "./src",
  fullyParallel: true,
  failOnFlakyTests: CI,
  forbidOnly: CI,
  retries: 1,
  outputDir: `${reportDir}/artifacts`,
  reporter: CI ? ciReporters : localReporters,
  use: {
    baseURL: galleryURL,
    reuseContext: true,
    trace: "retain-on-failure",
  },
  webServer: {
    command: "npm run serve:gallery",
    url: galleryURL,
    reuseExistingServer: !CI,
  },
});
