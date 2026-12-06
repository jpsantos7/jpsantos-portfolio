import { defineConfig, devices } from "@playwright/test";
import { previewPort, previewUrl } from "./scripts/preview-port.mjs";

export default defineConfig({
  testDir: "e2e",
  fullyParallel: true,
  forbidOnly: Boolean(process.env["CI"]),
  retries: process.env["CI"] ? 1 : 0,
  reporter: process.env["CI"]
    ? [["github"], ["html", { open: "never" }]]
    : "list",
  use: { baseURL: previewUrl() },
  webServer: {
    command: `npm run preview -- --port ${previewPort()}`,
    // Astro starts preview in the background when it detects an AI agent.
    env: { ASTRO_PREVIEW_BACKGROUND: "0" },
    url: previewUrl(),
    reuseExistingServer: !process.env["CI"],
  },
  projects: [
    { name: "chromium", use: { ...devices["Desktop Chrome"] } },
    { name: "firefox", use: { ...devices["Desktop Firefox"] } },
    { name: "webkit", use: { ...devices["Desktop Safari"] } },
  ],
});
