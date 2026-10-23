import { defineConfig, type ReporterDescription } from "@playwright/test";
import { environment } from "./test/environment.ts";

const CI = !!process.env["CI"];
const reportDir = `./reports`;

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
    baseURL: environment.baseUrl,
    reuseContext: true,
    trace: "retain-on-failure",
  },
  webServer: {
    command: "npm run serve",
    url: environment.baseUrl,
    reuseExistingServer: !CI,
  },
});
