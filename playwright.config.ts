import { defineConfig, devices } from "@playwright/test";
import {
  contactPorts,
  previewPort,
  previewUrl,
} from "./scripts/preview-port.mjs";

const ports = contactPorts();

export default defineConfig({
  testDir: "e2e",
  fullyParallel: true,
  forbidOnly: Boolean(process.env["CI"]),
  retries: process.env["CI"] ? 1 : 0,
  reporter: process.env["CI"]
    ? [["github"], ["html", { open: "never" }]]
    : "list",
  use: { baseURL: previewUrl() },
  webServer: [
    {
      command: `npm run preview -- --port ${previewPort()}`,
      // Astro starts preview in the background when it detects an AI agent.
      env: { ASTRO_PREVIEW_BACKGROUND: "0" },
      url: previewUrl(),
      reuseExistingServer: !process.env["CI"],
    },
    // Contact is on demand and `astro preview` cannot serve it (the Netlify adapter has no
    // preview server), so e2e/contact.spec.ts runs against `astro dev`, with a stub of Resend.
    // Every value below is a test value, not a real key.
    {
      command: `node e2e/support/resend-stub.mjs ${ports.stub}`,
      url: `http://localhost:${ports.stub}/sent`,
      reuseExistingServer: !process.env["CI"],
    },
    {
      command: `npm run dev -- --port ${ports.dev}`,
      env: {
        // Astro starts dev in the background when it detects an AI agent.
        ASTRO_DEV_BACKGROUND: "0",
        RESEND_API_KEY: "re_e2e_not_a_real_key",
        RESEND_API_URL: `http://localhost:${ports.stub}/emails`,
        CONTACT_SIGNING_SECRET: "e2e-signing-secret-not-real",
        CONTACT_FROM_ADDRESS: "from@e2e.test",
        CONTACT_PUBLIC_ADDRESS: "public@e2e.test",
      },
      url: `http://localhost:${ports.dev}/contact`,
      reuseExistingServer: !process.env["CI"],
    },
  ],
  projects: [
    { name: "chromium", use: { ...devices["Desktop Chrome"] } },
    { name: "firefox", use: { ...devices["Desktop Firefox"] } },
    { name: "webkit", use: { ...devices["Desktop Safari"] } },
  ],
});
